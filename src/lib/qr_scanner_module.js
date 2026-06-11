/**
 * Reusable QR Scanner Module
 * Maintains the exact same UI and functionality as original
 * Adds ability to configure allowed card types per page
 * 
 * Usage:
 * const scanner = new QRScannerModule({
 *     allowedCardTypes: ['phoneme'],
 *     onScanSuccess: (scannedData) => { handleCardSelection(scannedData); },
 *     checkPermission: () => { return !answered && exerciseStarted; }
 * });
 */

class QRScannerModule {
    constructor(config = {}) {
        // Configuration
        this.config = {
            allowedCardTypes: config.allowedCardTypes || ['phoneme'], // Which card types can be scanned
            onScanSuccess: config.onScanSuccess || (() => {}), // Callback when valid card scanned
            checkPermission: config.checkPermission || (() => true), // Check if scanning is allowed
            checkCardMatch: config.checkCardMatch || null, // Custom function to check if card matches
            scanCooldown: config.scanCooldown || 2000, // Cooldown between scans
            scanSound: config.scanSound || '/instructions/camera_check.mp3',
            autoStartOnPermission: config.autoStartOnPermission !== undefined ? config.autoStartOnPermission : true
        };
        
        // State
        this.html5QrCode = null;
        this.qrScannerActive = false;
        this.isProcessingQR = false;
        this.lastQRScanTime = 0;
        this.permissionGranted = false; // Track permission state
        
        // DOM elements
        this.qrScannerFloating = null;
        this.qrScannerToggle = null;
        this.qrCloseBtn = null;
        this.qrStatus = null;
        
        // Initialize
        this.init();
    }
    
    /**
     * Initialize the scanner
     */
    init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupDOM());
        } else {
            this.setupDOM();
        }
    }
    
    /**
     * Set up DOM elements and event listeners
     */
    setupDOM() {
        this.qrScannerFloating = document.getElementById('qr-scanner-floating');
        this.qrScannerToggle = document.getElementById('qr-scanner-toggle');
        this.qrCloseBtn = document.getElementById('qr-close-btn');
        this.qrStatus = document.getElementById('qr-status');
        
        if (!this.qrScannerToggle || !this.qrScannerFloating || !this.qrCloseBtn) {
            console.error('QR Scanner: Required DOM elements not found');
            return;
        }
        
        // Set up toggle button
        this.qrScannerToggle.addEventListener('click', () => this.toggleScanner());
        
        // Set up close button
        this.qrCloseBtn.addEventListener('click', () => this.closeScanner());
        
        // Check for camera permission and auto-start if configured
        if (this.config.autoStartOnPermission) {
            this.checkCameraPermission();
        }
    }
    
    /**
     * Check if camera permission is already granted
     */
    async checkCameraPermission() {
        try {
            if (navigator.permissions && navigator.permissions.query) {
                const result = await navigator.permissions.query({ name: 'camera' });
                
                if (result.state === 'granted') {
                    // Permission already granted - scanner is ready
                    this.permissionGranted = true;
                    console.log('Camera permission already granted');
                } else {
                    this.permissionGranted = false;
                }
                
                // Listen for permission changes
                result.addEventListener('change', () => {
                    this.permissionGranted = result.state === 'granted';
                });
            }
        } catch (error) {
            // Permission API not available or error - that's okay
            console.log('Could not check camera permission:', error);
        }
    }
    
    /**
     * Toggle scanner open/closed
     */
    toggleScanner() {
        if (this.qrScannerFloating.classList.contains('collapsed')) {
            this.openScanner();
        } else {
            this.closeScanner();
        }
    }
    
    /**
     * Open the scanner
     */
    openScanner() {
        this.qrScannerFloating.classList.remove('collapsed');
        this.qrScannerFloating.classList.add('expanded');
        
        if (!this.qrScannerActive) {
            this.initQRScanner();
        }
    }
    
    /**
     * Activate scanner in background (without opening widget)
     * Just turns button green and starts scanning
     */
    activateInBackground() {
        // Don't open the widget, just activate the scanner
        if (!this.qrScannerActive) {
            this.initQRScanner();
        }
    }
    
    /**
     * Close the scanner
     */
    closeScanner() {
        this.qrScannerFloating.classList.remove('expanded');
        this.qrScannerFloating.classList.add('collapsed');
        // Keep the QR reader element in DOM but hidden
    }
    
    /**
     * Initialize QR Scanner
     */
    initQRScanner() {
        if (this.qrScannerActive) return;
        
        // Clear any existing content in qr-reader to prevent duplicates
        const qrReaderDiv = document.getElementById("qr-reader");
        if (qrReaderDiv) {
            qrReaderDiv.innerHTML = '';
        }
        
        this.html5QrCode = new Html5Qrcode("qr-reader");

        const config = {
            fps: 10,
            qrbox: { width: 150, height: 150 },
            aspectRatio: 1.0
        };
        
        this.html5QrCode.start(
            { facingMode: "environment" },
            config,
            (decodedText, decodedResult) => this.onQRScanSuccess(decodedText, decodedResult),
            (errorMessage) => this.onQRScanError(errorMessage)
        ).then(() => {
            this.qrScannerActive = true;
            this.qrScannerToggle.classList.add('active');
            this.updateQRStatus('scanning', 'Klaar om te scannen');
        }).catch(err => {
            console.error("Error starting QR scanner:", err);
            this.updateQRStatus('error', 'Kan camera niet starten');
        });
    }
    
    /**
     * Handle successful QR scan
     */
    onQRScanSuccess(decodedText, decodedResult) {
        // Check if scanning is allowed (exercise started, not answered, etc.)
        if (!this.config.checkPermission()) {
            return;
        }
        
        if (this.isProcessingQR) return;
        
        const scannedData = decodedText.trim();
        
        // Parse the scanned data
        let cardData = null;
        let cardType = null;
        let cardValue = scannedData;
        
        // Try to parse as JSON first
        try {
            const parsed = JSON.parse(scannedData);
            cardType = parsed.type;
            cardData = parsed;
            cardValue = parsed.title || parsed.phoneme || parsed.word || scannedData;
        } catch (e) {
            // Not JSON, treat as plain text (phoneme title)
            cardType = 'phoneme'; // Default to phoneme for plain text
            cardData = { type: 'phoneme', title: scannedData };
        }
        
        // Check if this card type is allowed on this page
        if (cardType && !this.config.allowedCardTypes.includes(cardType)) {
            console.log(`Card type "${cardType}" not allowed on this page`);
            this.updateQRStatus('error', `Dit type kaartje (${cardType}) kan hier niet gescand worden`);
            setTimeout(() => {
                this.updateQRStatus('scanning', 'Klaar om te scannen');
            }, 2000);
            return;
        }
        
        // Check if card matches current exercise options (if custom check provided)
        let matchingCard = true;
        if (this.config.checkCardMatch) {
            matchingCard = this.config.checkCardMatch(cardValue, cardData);
        }
        
        if (matchingCard) {
            // Check cooldown - only process if cooldown time has passed
            const currentTime = Date.now();
            if (currentTime - this.lastQRScanTime < this.config.scanCooldown) {
                return; // Still in cooldown, ignore scan
            }
            
            this.lastQRScanTime = currentTime;
            this.isProcessingQR = true;
            
            // Play scan sound
            const scanSound = new Audio(this.config.scanSound);
            scanSound.play().catch(error => {
                console.log('Could not play scan sound:', error);
            });
            
            // Visual feedback on button even when collapsed
            this.qrScannerToggle.classList.add('scanning');
            setTimeout(() => {
                this.qrScannerToggle.classList.remove('scanning');
            }, 500);
            
            this.updateQRStatus('success', `Gescand: ${cardValue}`);
            
            // Call the success callback
            this.config.onScanSuccess(cardValue, cardData);
            
            // Reset processing flag after delay
            setTimeout(() => {
                this.isProcessingQR = false;
                this.updateQRStatus('waiting', 'Scan een kaart');
            }, 2000);
        }
    }
    
    /**
     * Handle QR scan error
     */
    onQRScanError(errorMessage) {
        // Ignore scan errors (they happen frequently during scanning)
    }
    
    /**
     * Update QR status display
     */
    updateQRStatus(type, message) {
        if (!this.qrStatus) return;
        
        this.qrStatus.className = `qr-status ${type}`;
        
        let icon = 'fa-camera';
        if (type === 'success') icon = 'fa-check-circle';
        if (type === 'error') icon = 'fa-exclamation-circle';
        if (type === 'waiting') icon = 'fa-hourglass-half';
        
        this.qrStatus.innerHTML = `<i class="fas ${icon}"></i> ${message}`;
    }
    
    /**
     * Stop the scanner
     */
    stopScanner() {
        if (this.html5QrCode && this.qrScannerActive) {
            this.html5QrCode.stop().then(() => {
                this.qrScannerActive = false;
                this.qrScannerToggle.classList.remove('active');
            }).catch(err => {
                console.error('Error stopping scanner:', err);
            });
        }
    }
    
    /**
     * Check if scanner is active
     */
    isActive() {
        return this.qrScannerActive;
    }
    
    /**
     * Check if camera permission is granted
     */
    hasPermission() {
        return this.permissionGranted;
    }
    
    /**
     * Update configuration
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
    }
    
    /**
     * Clean up
     */
    destroy() {
        this.stopScanner();
        
        if (this.qrScannerToggle) {
            this.qrScannerToggle.removeEventListener('click', () => this.toggleScanner());
        }
        
        if (this.qrCloseBtn) {
            this.qrCloseBtn.removeEventListener('click', () => this.closeScanner());
        }
    }
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = QRScannerModule;
}
