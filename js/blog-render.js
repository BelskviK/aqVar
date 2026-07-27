/**
 * AQ VAR — blog post renderer
 *
 * Shared by all three style preview pages: same forEach loop, same
 * markup/class names (post-card, post-photo, post-body, ...) on every
 * page. Only the CSS file each page links to is different — that's
 * what makes the three "styles" different, not the JS or the data.
 */
function renderPosts(containerId) {
  const container = document.getElementById(containerId);
  const posts = window.AQVAR_POSTS || [];
  if (!container) return;

  container.innerHTML = "";
  posts.forEach((post) => {
    const card = document.createElement("article");
    card.className = "post-card" + (post.photo ? "" : " no-photo");

    const photoHtml = post.photo
      ? `<div class="post-photo">
           <img src="${post.photo}" alt="${post.title}" loading="lazy" />
         </div>`
      : `<div class="post-photo post-photo-placeholder" aria-hidden="true">
           <span>🐾</span>
         </div>`;

    card.innerHTML = `
      ${photoHtml}
      <div class="post-body">
        <span class="post-category">${post.category}</span>
        <h3 class="post-title">${post.title}</h3>
        <p class="post-text">${post.body}</p>
      </div>
    `;
    container.appendChild(card);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  renderPosts("postsGrid");
});
