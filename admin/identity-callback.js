const identityToken = new URLSearchParams(window.location.hash.slice(1));
const identityActions = ['invite_token', 'recovery_token', 'confirmation_token', 'email_change_token'];

if (identityActions.some(action => identityToken.get(action))) {
  window.location.replace('/admin/' + window.location.hash);
}
