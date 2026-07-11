// middleware/auth.js — Admin session guard
module.exports = {
  requireAuth: (req, res, next) => {
    if (req.session && req.session.admin) {
      return next();
    }
    req.flash('error', 'Please login to access the admin panel.');
    return res.redirect('/admin/login');
  },

  redirectIfAuth: (req, res, next) => {
    if (req.session && req.session.admin) {
      return res.redirect('/admin/dashboard');
    }
    return next();
  }
};
