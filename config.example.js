// FactFlow config.example.js
// Copy this file to config.js and paste your free keys between the quotes.
// config.js is in .gitignore, so your keys stay on your computer.
//   FEC key:          https://api.data.gov/signup/
//   Congress.gov key: https://api.congress.gov/sign-up/
(function () {
  const FF = (window.FF = window.FF || {});
  FF.config = {
    FEC_KEY: 'PASTE_FEC_KEY_HERE',
    CONGRESS_GOV_KEY: 'PASTE_CONGRESS_KEY_HERE',
  };
})();
