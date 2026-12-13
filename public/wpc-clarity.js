/**
 * Microsoft Clarity initialisation loader for WPCarePoint (Project: ufws8k2oq2).
 * Strictly gated to the live canonical production domain (wpcarepoint.co.uk)
 * and disabled on all preview, staging, localhost, and private admin URLs.
 */
(function (c, l, a, r, i, t, y) {
  try {
    var loc = c.location;
    if (!loc) return;
    var hostname = String(loc.hostname || '').toLowerCase();
    var pathname = String(loc.pathname || '').toLowerCase();
    if (hostname !== 'wpcarepoint.co.uk') return;
    if (pathname === '/69admin' || pathname.indexOf('/69admin/') === 0) return;

    c[a] =
      c[a] ||
      function () {
        (c[a].q = c[a].q || []).push(arguments);
      };
    t = l.createElement(r);
    t.async = 1;
    t.src = 'https://www.clarity.ms/tag/' + i;
    y = l.getElementsByTagName(r)[0];
    if (y && y.parentNode) {
      y.parentNode.insertBefore(t, y);
    } else if (l.head) {
      l.head.appendChild(t);
    }
  } catch {
    // Do not throw if browser privacy extensions restrict location or script insertion
  }
})(window, document, 'clarity', 'script', 'ufws8k2oq2');
