// Media Player Main JavaScript File
// Shared functionality across all pages

// Global variables
let mediaPlayer = {
    currentFiles: [],
    currentIndex: 0,
    isPlaying: false,
    volume: 0.7,
    playbackRate: 1.0,
    isShuffled: false,
    isRepeating: false,
    theme: 'dark'
};

// Utility functions
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

function getFileExtension(filename) {
    return filename.slice((filename.lastIndexOf('.') - 1 >>> 0) + 2).toLowerCase();
}

function getFileType(filename) {
    const extension = getFileExtension(filename);
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'tiff'];
    const videoExtensions = ['mp4', 'webm', 'ogg', 'mov', 'avi', 'mkv', 'flv', 'wmv'];
    const audioExtensions = ['mp3', 'wav', 'flac', 'ogg', 'aac', 'm4a', 'wma'];
    
    if (imageExtensions.includes(extension)) return 'image';
    if (videoExtensions.includes(extension)) return 'video';
    if (audioExtensions.includes(extension)) return 'audio';
    return 'unknown';
}

// Local Storage Management
function saveToLocalStorage(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
        console.error('Error saving to localStorage:', error);
    }
}

function loadFromLocalStorage(key, defaultValue = null) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : defaultValue;
    } catch (error) {
        console.error('Error loading from localStorage:', error);
        return defaultValue;
    }
}

// Theme Management
function initializeTheme() {
    const savedTheme = loadFromLocalStorage('mediaPlayerTheme', 'dark');
    setTheme(savedTheme);
    
    // Theme toggle button
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
}

function setTheme(theme) {
    mediaPlayer.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    saveToLocalStorage('mediaPlayerTheme', theme);
    
    // Update theme toggle icon
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        const icon = themeToggle.querySelector('svg');
        if (theme === 'dark') {
            icon.innerHTML = '<path d="M10 2L13.09 8.26L20 9L14 14.74L15.18 21.02L10 17.77L4.82 21.02L6 14.74L0 9L6.91 8.26L10 2Z"/>';
        } else {
            icon.innerHTML = '<path fill-rule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clip-rule="evenodd"/>';
        }
    }
}

function toggleTheme() {
    const newTheme = mediaPlayer.theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    
    // Animate theme change
    anime({
        targets: 'body',
        backgroundColor: newTheme === 'dark' ? '#1a1a1a' : '#ffffff',
        duration: 500,
        easing: 'easeInOutQuad'
    });
}

// Animation utilities
function animateElement(element, animation) {
    return anime({
        targets: element,
        ...animation
    });
}

function staggerAnimation(elements, animation, staggerDelay = 100) {
    return anime({
        targets: elements,
        delay: anime.stagger(staggerDelay),
        ...animation
    });
}

// Progress bar utilities
function createProgressBar(container, onSeek) {
    const progressBar = document.createElement('div');
    progressBar.className = 'progress-bar';
    progressBar.innerHTML = '<div class="progress-fill"></div>';
    
    if (container) {
        container.appendChild(progressBar);
    }
    
    progressBar.addEventListener('click', (e) => {
        const rect = progressBar.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / rect.width;
        if (onSeek) onSeek(percent);
    });
    
    return progressBar;
}

function updateProgressBar(progressBar, percent) {
    const fill = progressBar.querySelector('.progress-fill');
    if (fill) {
        fill.style.width = `${Math.max(0, Math.min(100, percent * 100))}%`;
    }
}

// Volume control utilities
function createVolumeControl(container, onVolumeChange) {
    const volumeContainer = document.createElement('div');
    volumeContainer.className = 'flex items-center space-x-2';
    volumeContainer.innerHTML = `
        <button class="control-button p-2 rounded-lg volume-btn">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.793L4.828 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.828l3.555-3.793A1 1 0 019.383 3.076zM8 5.04L5.707 7.293A1 1 0 005 8H3v4h2a1 1 0 01.707.293L8 14.96V5.04z" clip-rule="evenodd"/>
                <path d="M11.025 7.05a2.5 2.5 0 010 5.9.75.75 0 01-.6-1.374 1 1 0 000-3.052.75.75 0 01.6-1.374z"/>
                <path d="M13.73 4.22a.75.75 0 011.06.04 6.5 6.5 0 010 11.48.75.75 0 11-1.1-1.02 5 5 0 000-9.44.75.75 0 01.04-1.06z"/>
            </svg>
        </button>
        <div class="volume-slider">
            <div class="volume-fill"></div>
        </div>
    `;
    
    if (container) {
        container.appendChild(volumeContainer);
    }
    
    const volumeSlider = volumeContainer.querySelector('.volume-slider');
    const volumeFill = volumeContainer.querySelector('.volume-fill');
    
    volumeSlider.addEventListener('click', (e) => {
        const rect = volumeSlider.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / rect.width;
        const volume = Math.max(0, Math.min(1, percent));
        
        updateVolumeDisplay(volumeSlider, volume);
        if (onVolumeChange) onVolumeChange(volume);
    });
    
    return { container: volumeContainer, slider: volumeSlider, fill: volumeFill };
}

function updateVolumeDisplay(volumeSlider, volume) {
    const fill = volumeSlider.querySelector('.volume-fill');
    if (fill) {
        fill.style.width = `${Math.max(0, Math.min(100, volume * 100))}%`;
    }
}

// Keyboard shortcuts management
function initializeKeyboardShortcuts(shortcuts) {
    document.addEventListener('keydown', (e) => {
        // Don't handle shortcuts when typing in input fields
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            return;
        }
        
        const shortcut = shortcuts[e.key];
        if (shortcut) {
            e.preventDefault();
            shortcut(e);
        }
    });
}

// File drag and drop utilities
function initializeDragDrop(dropZone, onFilesDropped) {
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    
    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });
    
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        
        const files = Array.from(e.dataTransfer.files);
        if (onFilesDropped) onFilesDropped(files);
    });
}

// Notification system
function showNotification(message, type = 'info', duration = 3000) {
    const notification = document.createElement('div');
    notification.className = `fixed top-20 right-6 z-50 px-6 py-4 rounded-lg shadow-lg transform translate-x-full transition-transform duration-300 ${
        type === 'success' ? 'bg-green-600' :
        type === 'error' ? 'bg-red-600' :
        type === 'warning' ? 'bg-yellow-600' :
        'bg-blue-600'
    } text-white`;
    
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Animate out and remove
    setTimeout(() => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, duration);
}

// Loading states
function showLoading(element, text = 'جاري التحميل...') {
    const loading = document.createElement('div');
    loading.className = 'flex items-center justify-center p-8';
    loading.innerHTML = `
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-gold mr-4"></div>
        <span class="text-text-secondary">${text}</span>
    `;
    
    element.appendChild(loading);
    return loading;
}

function hideLoading(loadingElement) {
    if (loadingElement && loadingElement.parentNode) {
        loadingElement.parentNode.removeChild(loadingElement);
    }
}

// Error handling
function handleError(error, context = '') {
    console.error(`Error in ${context}:`, error);
    showNotification(
        `حدث خطأ ${context ? 'في ' + context : ''}. الرجاء المحاولة مرة أخرى.`,
        'error'
    );
}

// Performance monitoring
function measurePerformance(name, fn) {
    const start = performance.now();
    const result = fn();
    const end = performance.now();
    console.log(`${name} took ${end - start} milliseconds`);
    return result;
}

// Debounce utility
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Throttle utility
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Media metadata extraction (placeholder)
async function extractMediaMetadata(file) {
    return new Promise((resolve) => {
        const metadata = {
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: new Date(file.lastModified),
            extension: getFileExtension(file.name)
        };
        
        // For images, extract dimensions
        if (file.type.startsWith('image/')) {
            const img = new Image();
            img.onload = () => {
                resolve({
                    ...metadata,
                    width: img.width,
                    height: img.height
                });
            };
            img.src = URL.createObjectURL(file);
        } else {
            resolve(metadata);
        }
    });
}

// Initialize common functionality when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeTheme();
    
    // Add smooth scrolling
    document.documentElement.style.scrollBehavior = 'smooth';
    
    // Initialize page-specific functionality
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    
    switch(currentPage) {
        case 'index.html':
        case '':
            initializeHomePage();
            break;
        case 'image-viewer.html':
            initializeImageViewer();
            break;
        case 'video-player.html':
            initializeVideoPlayer();
            break;
        case 'music-player.html':
            initializeMusicPlayer();
            break;
    }
});

// Page-specific initialization functions
function initializeHomePage() {
    // Additional home page initialization if needed
    console.log('Home page initialized');
}

function initializeImageViewer() {
    // Additional image viewer initialization if needed
    console.log('Image viewer initialized');
}

function initializeVideoPlayer() {
    // Additional video player initialization if needed
    console.log('Video player initialized');
}

function initializeMusicPlayer() {
    // Additional music player initialization if needed
    console.log('Music player initialized');
}

// Export functions for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        formatFileSize,
        formatTime,
        getFileType,
        showNotification,
        animateElement,
        staggerAnimation,
        debounce,
        throttle,
        mediaPlayer
    };
}