const galleryData = Array.from(document.querySelectorAll(".gallery-item"), item => ({
  src: item.querySelector("img").src,
  tag: item.querySelector(".gallery-tag").textContent,
  description: item.querySelector(".gallery-description").textContent
}));

let currentImageIndex = 0;

// DOM Elements
const galleryModal = document.getElementById('galleryModal');
const modalBackdrop = document.getElementById('modalBackdrop');
const modalImage = document.getElementById('modalImage');
const modalTag = document.getElementById('modalTag');
const modalDesc = document.getElementById('modalDesc');
const modalClose = document.getElementById('modalClose');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');

// Gallery items
const galleryItems = document.querySelectorAll('.gallery-item');

// Initialize gallery
function initGallery() {
  galleryItems.forEach((item, index) => {
    const img = item.querySelector('.gallery-image');
    img.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openModal(index);
      }
    });
    img.addEventListener('click', () => {
      openModal(index);
    });
  });

  // Modal controls
  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', closeModal);
  prevBtn.addEventListener('click', showPrevious);
  nextBtn.addEventListener('click', showNext);

  // Keyboard navigation
  document.addEventListener('keydown', handleKeyboard);
}

// Open modal
function openModal(index) {
  currentImageIndex = index;
  updateModalContent();
  galleryModal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

// Close modal
function closeModal() {
  galleryModal.classList.remove('active');
  document.body.style.overflow = '';
}

// Update modal content
function updateModalContent() {
  const data = galleryData[currentImageIndex];
  modalImage.src = data.src;
  modalImage.alt = data.description;
  modalTag.textContent = data.tag;
  modalDesc.textContent = data.description;
}

// Show next image
function showNext() {
  currentImageIndex = (currentImageIndex + 1) % galleryData.length;
  updateModalContent();
  // Add animation
  animateImageChange();
}

// Show previous image
function showPrevious() {
  currentImageIndex = (currentImageIndex - 1 + galleryData.length) % galleryData.length;
  updateModalContent();
  // Add animation
  animateImageChange();
}

// Animate image change
function animateImageChange() {
  modalImage.style.animation = 'none';
  setTimeout(() => {
    modalImage.style.animation = 'fadeIn 0.3s ease-out';
  }, 10);
}

// Handle keyboard navigation
function handleKeyboard(e) {
  if (!galleryModal.classList.contains('active')) return;

  switch (e.key) {
    case 'ArrowLeft':
      showPrevious();
      break;
    case 'ArrowRight':
      showNext();
      break;
    case 'Escape':
      closeModal();
      break;
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGallery);
} else {
  initGallery();
}
