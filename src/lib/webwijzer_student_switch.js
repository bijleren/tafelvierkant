/**
 * Webwijzer Student Switch - JavaScript Component
 * 
 * This module handles webwijzer QR code scanning for student switching.
 * 
 * Usage:
 *   1. Include this script in your page
 *   2. Initialize after DOM is ready:
 *      
 *      const webwijzer = new WebwijzerStudentSwitch({
 *          currentStudentId: '<?php echo $selectedStudentId; ?>',
 *          currentPageUrl: 'practice_phoneme_listen_select.php',
 *          ajaxEndpoint: 'practice_phoneme_listen_select.php',
 *          onSwitchStart: function(studentId, studentName) { },  // optional callback
 *          onSwitchCancel: function() { },                       // optional callback
 *          onSwitchComplete: function(studentId) { }             // optional callback
 *      });
 *   
 *   3. In your QR scanner success handler, call:
 *      if (webwijzer.isWebwijzerUrl(scannedText)) {
 *          webwijzer.handleWebwijzerScan(scannedText);
 *          return; // Don't process as regular QR code
 *      }
 */

class WebwijzerStudentSwitch {
    constructor(options) {
        this.currentStudentId = options.currentStudentId || '';
        this.currentPageUrl = options.currentPageUrl || window.location.pathname.split('/').pop();
        this.ajaxEndpoint = options.ajaxEndpoint || this.currentPageUrl;
        this.onSwitchStart = options.onSwitchStart || function() {};
        this.onSwitchCancel = options.onSwitchCancel || function() {};
        this.onSwitchComplete = options.onSwitchComplete || function() {};
        this.onStatusUpdate = options.onStatusUpdate || function() {};
        
        // Internal state
        this.countdown = null;
        this.timeLeft = 5;
        this.pendingStudentId = null;
        this.isProcessing = false;
        this.circumference = 2 * Math.PI * 45; // ~283
        
        // DOM elements
        this.modal = document.getElementById('student-switch-modal');
        this.studentNameEl = document.getElementById('switch-student-name');
        this.countdownNumberEl = document.getElementById('countdown-number');
        this.countdownTextEl = document.getElementById('countdown-text');
        this.countdownProgressEl = document.getElementById('countdown-progress');
        this.cancelBtn = document.getElementById('cancel-switch-btn');
        
        // Bind cancel button
        if (this.cancelBtn) {
            this.cancelBtn.addEventListener('click', () => this.cancelSwitch());
        }
    }
    
    /**
     * Check if a scanned text is a webwijzer URL
     */
    isWebwijzerUrl(text) {
        return text.includes('bijleer.school/webwijzer') || text.includes('webwijzer?h=');
    }
    
    /**
     * Extract the access_hash from a webwijzer URL
     */
    extractAccessHash(url) {
        try {
            let hashParam = '';
            if (url.includes('?h=')) {
                hashParam = url.split('?h=')[1];
                if (hashParam.includes('&')) {
                    hashParam = hashParam.split('&')[0];
                }
            }
            return decodeURIComponent(hashParam);
        } catch (e) {
            console.error('Error extracting access_hash:', e);
            return null;
        }
    }
    
    /**
     * Look up a student by their access_hash via AJAX
     */
    lookupStudent(accessHash) {
        return fetch(this.ajaxEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                action: 'lookup_webwijzer',
                access_hash: accessHash
            })
        })
        .then(response => response.json());
    }
    
    /**
     * Handle a webwijzer QR code scan
     * Call this from your QR scanner's success handler
     */
    handleWebwijzerScan(scannedText) {
        if (this.isProcessing) return;
        this.isProcessing = true;
        
        const accessHash = this.extractAccessHash(scannedText);
        console.log('Webwijzer detected, access_hash:', accessHash);
        
        if (!accessHash) {
            this.onStatusUpdate('error', 'Ongeldige webwijzer kaart');
            setTimeout(() => {
                this.isProcessing = false;
                this.onStatusUpdate('waiting', 'Scan een kaart');
            }, 2000);
            return;
        }
        
        // Play scan sound
        this.playScanSound();
        this.onStatusUpdate('success', 'Webwijzer kaart gedetecteerd...');
        
        // Look up the student
        this.lookupStudent(accessHash)
            .then(data => {
                console.log('Webwijzer lookup response:', data);
                
                if (data.success && data.student) {
                    // Check if it's a different student
                    if (data.student.id !== this.currentStudentId) {
                        console.log('Different student - showing switch modal');
                        this.startCountdown(data.student.id, data.student.display_name);
                    } else {
                        console.log('Same student - showing confirmation');
                        this.onStatusUpdate('success', 'Dezelfde leerling');
                        setTimeout(() => {
                            this.isProcessing = false;
                            this.onStatusUpdate('waiting', 'Scan een kaart');
                        }, 2000);
                    }
                } else {
                    console.log('Student not found:', data.message);
                    this.onStatusUpdate('error', data.message || 'Leerling niet gevonden');
                    setTimeout(() => {
                        this.isProcessing = false;
                        this.onStatusUpdate('waiting', 'Scan een kaart');
                    }, 2000);
                }
            })
            .catch(error => {
                console.error('Webwijzer lookup error:', error);
                this.onStatusUpdate('error', 'Fout bij opzoeken');
                setTimeout(() => {
                    this.isProcessing = false;
                    this.onStatusUpdate('waiting', 'Scan een kaart');
                }, 2000);
            });
    }
    
    /**
     * Start the countdown to switch students
     */
    startCountdown(newStudentId, studentName) {
        this.pendingStudentId = newStudentId;
        this.timeLeft = 5;
        
        // Update modal content
        if (this.studentNameEl) {
            this.studentNameEl.textContent = studentName;
        }
        if (this.countdownNumberEl) {
            this.countdownNumberEl.textContent = '5';
        }
        if (this.countdownTextEl) {
            this.countdownTextEl.textContent = '5';
        }
        if (this.countdownProgressEl) {
            this.countdownProgressEl.style.strokeDashoffset = '0';
        }
        
        // Show modal
        if (this.modal) {
            this.modal.classList.remove('hidden');
        }
        
        // Callback
        this.onSwitchStart(newStudentId, studentName);
        
        // Start countdown
        this.countdown = setInterval(() => {
            this.timeLeft--;
            
            if (this.countdownNumberEl) {
                this.countdownNumberEl.textContent = this.timeLeft;
            }
            if (this.countdownTextEl) {
                this.countdownTextEl.textContent = this.timeLeft;
            }
            if (this.countdownProgressEl) {
                const offset = this.circumference * ((5 - this.timeLeft) / 5);
                this.countdownProgressEl.style.strokeDashoffset = offset;
            }
            
            if (this.timeLeft <= 0) {
                clearInterval(this.countdown);
                this.countdown = null;
                
                // Callback before redirect
                this.onSwitchComplete(this.pendingStudentId);
                
                // Redirect to same page with new student
                window.location.href = `${this.currentPageUrl}?student_id=${this.pendingStudentId}`;
            }
        }, 1000);
    }
    
    /**
     * Cancel the student switch
     */
    cancelSwitch() {
        if (this.countdown) {
            clearInterval(this.countdown);
            this.countdown = null;
        }
        this.pendingStudentId = null;
        
        if (this.modal) {
            this.modal.classList.add('hidden');
        }
        
        this.isProcessing = false;
        this.onSwitchCancel();
        this.onStatusUpdate('waiting', 'Scan een kaart');
    }
    
    /**
     * Play the scan confirmation sound
     */
    playScanSound() {
        const scanSound = new Audio('/instructions/camera_check.mp3');
        scanSound.play().catch(error => {
            console.log('Could not play scan sound:', error);
        });
    }
    
    /**
     * Check if currently processing a webwijzer scan
     */
    isCurrentlyProcessing() {
        return this.isProcessing;
    }
    
    /**
     * Reset processing state (call after cooldown)
     */
    resetProcessing() {
        this.isProcessing = false;
    }
}

// Export for use as module or global
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WebwijzerStudentSwitch;
}
