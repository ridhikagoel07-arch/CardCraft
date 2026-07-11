// admin.js — Admin Panel JavaScript

document.addEventListener('DOMContentLoaded', () => {

  // ─── Sidebar mobile toggle ──────────────────────
  const sidebar = document.getElementById('sidebar');
  const toggle  = document.getElementById('sidebarToggle');
  if (toggle && sidebar) {
    toggle.addEventListener('click', () => sidebar.classList.toggle('open'));
    // Close on outside click
    document.addEventListener('click', (e) => {
      if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && !toggle.contains(e.target)) {
        sidebar.classList.remove('open');
      }
    });
  }

  // ─── Auto-hide alerts after 4 seconds ──────────
  document.querySelectorAll('.alert').forEach(alert => {
    setTimeout(() => {
      alert.style.transition = 'opacity 0.4s';
      alert.style.opacity    = '0';
      setTimeout(() => alert.remove(), 400);
    }, 4000);
  });

  // ─── Confirm before form submit on delete ───────
  document.querySelectorAll('form[data-confirm]').forEach(form => {
    form.addEventListener('submit', (e) => {
      if (!confirm(form.dataset.confirm)) e.preventDefault();
    });
  });

  // ─── File input preview ─────────────────────────
  document.querySelectorAll('input[type="file"]').forEach(input => {
    input.addEventListener('change', function () {
      const label = this.previousElementSibling;
      if (this.files.length > 0) {
        const names = Array.from(this.files).map(f => f.name).join(', ');
        const info  = this.nextElementSibling;
        if (info && info.tagName === 'SMALL') {
          info.textContent = `${this.files.length} file(s): ${names.substring(0, 60)}${names.length > 60 ? '...' : ''}`;
        }
      }
    });
  });

  // ─── Date field: set min to today ───────────────
  const dateInputs = document.querySelectorAll('input[type="date"]');
  const today      = new Date().toISOString().split('T')[0];
  dateInputs.forEach(d => { if (!d.value) d.min = today; });

});
