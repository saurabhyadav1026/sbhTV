// TV Hub JavaScript - Optimized for Performance

// Global variables
let channels = [];
let currentCategory = 'all';
let isFloatingVisible = false;
let scrollTimeout;

// Cache DOM elements for better performance
const mainVideoSection = document.getElementById('main-video-section');
const floatingVideo = document.getElementById('floating-video');
const mainPlayer = document.getElementById('video-player');
const floatingPlayer = document.getElementById('floating-video-player');
const channelContainer = document.getElementById('channel-container');

// Load channels from JSON file with caching
function loadChannels() {
    if (channels.length > 0) {
        displayChannels();
        loadLastPlayedChannel();
        return;
    }

    const xhr = new XMLHttpRequest();
    xhr.open('GET', 'channels.json', true);
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                channels = JSON.parse(xhr.responseText);
                displayChannels();
                loadLastPlayedChannel();
            } catch (e) {
                channelContainer.innerHTML = '<p>Error parsing channel data.</p>';
            }
        } else {
            channelContainer.innerHTML = '<p>Error loading channels. Please ensure you are accessing the website via http://localhost:8000/index.html</p>';
        }
    };
    xhr.onerror = function() {
        channelContainer.innerHTML = '<p>Network error loading channels. Please ensure the local server is running and you are accessing via http://localhost:8000/index.html</p>';
    };
    xhr.send();
}

// Display channels based on current category with debouncing
function displayChannels() {
    channelContainer.innerHTML = '';

    const filteredChannels = currentCategory === 'all'
        ? channels
        : channels.filter(channel => channel.Type === currentCategory);

    // Use document fragment for better performance
    const fragment = document.createDocumentFragment();
    filteredChannels.forEach(channel => {
        fragment.appendChild(createChannelCard(channel));
    });
    channelContainer.appendChild(fragment);
}

// Create a channel card element with optimized event handling
function createChannelCard(channel) {
    const col = document.createElement('div');
    col.className = 'col-lg-3 col-md-4 col-sm-6';

    const card = document.createElement('div');
    card.className = 'card channel-card h-100';
    card.onclick = () => playChannel(channel);

    const img = document.createElement('img');
    img.className = 'card-img-top';
    img.src = channel['Channel Logo'] || `https://via.placeholder.com/300x150/333/fff?text=${encodeURIComponent(channel['Channel Name'])}`;
    img.alt = channel['Channel Name'];
    img.loading = 'lazy'; // Lazy loading for better performance

    const cardBody = document.createElement('div');
    cardBody.className = 'card-body d-flex align-items-center';

    const title = document.createElement('h5');
    title.className = 'card-title mb-0';
    title.textContent = channel['Channel Name'];

    cardBody.appendChild(title);
    card.appendChild(img);
    card.appendChild(cardBody);
    col.appendChild(card);

    return col;
}

// Play selected channel with optimized sync
function playChannel(channel) {
    // Save to localStorage
    localStorage.setItem('lastPlayedChannel', JSON.stringify(channel));

    // Set source for main player
    const channelLink = channel['Channel link'];
    mainPlayer.src = channelLink;

    // Play the main player with error handling
    mainPlayer.play().catch(error => {
        console.log('Autoplay blocked for main player:', error);
    });

    // If floating player is visible, move main player to floating container
    if (isFloatingVisible) {
        movePlayerToFloating();
    }
}

// Sync floating player with main player
function syncFloatingPlayer() {
    floatingPlayer.currentTime = mainPlayer.currentTime;
    floatingPlayer.volume = mainPlayer.volume;
    floatingPlayer.muted = mainPlayer.muted;
    floatingPlayer.play().catch(error => {
        console.log('Autoplay blocked for floating player:', error);
    });
}

// Move main player to floating container
function movePlayerToFloating() {
    const floatingContainer = document.getElementById('floating-video-container');
    const mainContainer = document.getElementById('main-video-container');

    // Move the video element to floating container
    floatingContainer.appendChild(mainPlayer);

    // Apply floating styles
    mainPlayer.className = 'floating-video-element';
    mainPlayer.style.maxHeight = '180px';
}

// Move floating player back to main container
function movePlayerToMain() {
    const floatingContainer = document.getElementById('floating-video-container');
    const mainContainer = document.getElementById('main-video-container');

    // Move the video element back to main container
    mainContainer.appendChild(mainPlayer);

    // Restore main player styles
    mainPlayer.className = 'w-100';
    mainPlayer.style.maxHeight = '500px';
}

// Handle category button clicks with debouncing
function setupCategoryButtons() {
    const buttons = document.querySelectorAll('.category-btn');
    buttons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons
            buttons.forEach(btn => btn.classList.remove('active'));
            // Add active class to clicked button
            button.classList.add('active');
            // Update current category
            currentCategory = button.dataset.category;
            // Display filtered channels with debouncing
            clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(displayChannels, 100);
        });
    });
}

// Load last played channel from localStorage
function loadLastPlayedChannel() {
    const lastPlayed = localStorage.getItem('lastPlayedChannel');
    if (lastPlayed) {
        try {
            const channel = JSON.parse(lastPlayed);
            playChannel(channel);
        } catch (e) {
            playRandomChannel();
        }
    } else {
        playRandomChannel();
    }
}

// Initialize floating video container and resize handles
function initFloatingContainer() {
    const floatingContainer = document.getElementById('floating-video-container');
    floatingContainer.className = 'floating-video-element';

    // Initialize drag and resize functionality
    initDragAndResize();
}

// Initialize drag and resize functionality
function initDragAndResize() {
    const floatingVideo = document.getElementById('floating-video');
    const resizeSE = document.getElementById('resize-se');
    const resizeS = document.getElementById('resize-s');
    const resizeE = document.getElementById('resize-e');
    const closeBtn = document.getElementById('close-floating');

    let isDragging = false;
    let isResizing = false;
    let currentHandle = null;
    let startX, startY, startWidth, startHeight, startLeft, startTop;

    function startDrag(e) {
        if (isResizing || e.target.closest('.resize-handle') || e.target === closeBtn || e.target.tagName === 'VIDEO') return;

        console.log('Starting drag');
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        const rect = floatingVideo.getBoundingClientRect();
        startLeft = rect.left;
        startTop = rect.top;

        floatingVideo.classList.add('dragging');
        floatingVideo.style.position = 'fixed';
        floatingVideo.style.bottom = 'auto';
        floatingVideo.style.right = 'auto';
        document.addEventListener('mousemove', drag);
        document.addEventListener('mouseup', stopDrag);
        e.preventDefault();
    }

    function drag(e) {
        if (!isDragging) return;

        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;

        let newLeft = startLeft + deltaX;
        let newTop = startTop + deltaY;

        // Keep within viewport bounds
        const maxLeft = window.innerWidth - floatingVideo.offsetWidth;
        const maxTop = window.innerHeight - floatingVideo.offsetHeight;

        newLeft = Math.max(0, Math.min(maxLeft, newLeft));
        newTop = Math.max(0, Math.min(maxTop, newTop));

        floatingVideo.style.left = newLeft + 'px';
        floatingVideo.style.top = newTop + 'px';
    }

    function stopDrag() {
        console.log('Stopping drag');
        isDragging = false;
        floatingVideo.classList.remove('dragging');
        document.removeEventListener('mousemove', drag);
        document.removeEventListener('mouseup', stopDrag);
    }

    function startResize(e, handle) {
        isResizing = true;
        currentHandle = handle;
        startX = e.clientX;
        startY = e.clientY;
        startWidth = floatingVideo.offsetWidth;
        startHeight = floatingVideo.offsetHeight;

        document.addEventListener('mousemove', resize);
        document.addEventListener('mouseup', stopResize);
        e.preventDefault();
    }

    function resize(e) {
        if (!isResizing) return;

        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;

        let newWidth = startWidth;
        let newHeight = startHeight;

        if (currentHandle === 'se') {
            newWidth = startWidth + deltaX;
            newHeight = startHeight + deltaY;
        } else if (currentHandle === 's') {
            newHeight = startHeight + deltaY;
        } else if (currentHandle === 'e') {
            newWidth = startWidth + deltaX;
        }

        // Apply constraints
        const minWidth = 200;
        const minHeight = 150;
        const maxWidth = window.innerWidth * 0.8;
        const maxHeight = window.innerHeight * 0.6;

        newWidth = Math.max(minWidth, Math.min(maxWidth, newWidth));
        newHeight = Math.max(minHeight, Math.min(maxHeight, newHeight));

        floatingVideo.style.width = newWidth + 'px';
        floatingVideo.style.height = newHeight + 'px';
    }

    function stopResize() {
        isResizing = false;
        currentHandle = null;
        document.removeEventListener('mousemove', resize);
        document.removeEventListener('mouseup', stopResize);
    }

    // Add event listeners
    floatingVideo.addEventListener('mousedown', startDrag);
    resizeSE.addEventListener('mousedown', (e) => startResize(e, 'se'));
    resizeS.addEventListener('mousedown', (e) => startResize(e, 's'));
    resizeE.addEventListener('mousedown', (e) => startResize(e, 'e'));
}

// Play a random channel
function playRandomChannel() {
    if (channels.length > 0) {
        const randomIndex = Math.floor(Math.random() * channels.length);
        playChannel(channels[randomIndex]);
    }
}

// Handle scroll to show/hide floating video with throttling
function handleScroll() {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
        const mainVideoRect = mainVideoSection.getBoundingClientRect();

        if (mainVideoRect.bottom < 0 && !isFloatingVisible) {
            // Show floating video when main video section is completely scrolled out of view
            floatingVideo.classList.add('visible');
            isFloatingVisible = true;
            movePlayerToFloating();
        } else if (mainVideoRect.top >= 0 && isFloatingVisible) {
            // Hide floating video when scrolling up and reaching the play div
            floatingVideo.classList.remove('visible');
            isFloatingVisible = false;
            movePlayerToMain();
        }
    }, 16); // ~60fps throttling
}

// Close floating video manually
function setupFloatingVideoControls() {
    const closeBtn = document.getElementById('close-floating');

    closeBtn.addEventListener('click', () => {
        floatingVideo.classList.remove('visible');
        isFloatingVisible = false;
        movePlayerToMain();
    });
}

// Initialize the application
function init() {
    loadChannels();
    setupCategoryButtons();
    setupFloatingVideoControls();

    // Add throttled scroll event listener
    window.addEventListener('scroll', handleScroll, { passive: true });
}

// Space key listener for play/pause
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        const video = document.getElementById('video-player');
        if (video.paused) {
            video.play();
        } else {
            video.pause();
        }
    }
});

// Run initialization when DOM is loaded
document.addEventListener('DOMContentLoaded', init);
