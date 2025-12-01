// upload-icon-animation.js - Animate upload icon on click
document.addEventListener('DOMContentLoaded', () => {
  // Find all upload buttons (they have icons with src containing "Upload icon")
  const uploadButtons = document.querySelectorAll('button img[src*="Upload icon"]');
  
  uploadButtons.forEach(img => {
    // Get the parent button
    const btn = img.closest('button');
    if (!btn) return;
    
    // Add click handler to animate the icon
    btn.addEventListener('click', () => {
      // Swap to selected version temporarily
      const currentSrc = img.src;
      const isSelected = currentSrc.includes('Selected');
      
      // Determine the new src
      let newSrc;
      if (isSelected) {
        newSrc = currentSrc.replace('Selected', '').replace('  ', ' ').trim();
      } else {
        // Find the selected version
        newSrc = currentSrc.replace('Upload icon.svg', 'Upload Icon Selected.svg');
      }
      
      // Change the src
      img.src = newSrc;
      
      // Revert after 150ms for a quick flash effect
      setTimeout(() => {
        img.src = currentSrc;
      }, 150);
    });
  });
});
