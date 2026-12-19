// Admin 074: the link of an invitation carries its token in the path, /invite/<token>. The Umami
// tracker sends the path as url and the previous page as referrer, so this hook, which the tracker
// tag names in data-before-send, writes /invite/[token] in both before any request leaves the page.
// The token is never stored outside its hash (Backend 129, acceptance criterion 3). It is a file of
// its own, not an inline script, because the Admin Content-Security-Policy allows only 'self'.
window.umamiBeforeSend = function (type, payload) {
  if (!payload) return payload;
  var hide = function (value) {
    return typeof value === 'string' ? value.replace(/\/invite\/[^/?#]+/g, '/invite/[token]') : value;
  };
  return Object.assign({}, payload, { url: hide(payload.url), referrer: hide(payload.referrer) });
};
