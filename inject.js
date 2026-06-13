// This script runs in the MAIN world to override native browser functions
(function() {
  const originalAlert = window.alert;
  const originalConfirm = window.confirm;

  window.alert = function(msg) {
    console.log("AICTE Bot (MAIN): Suppressed alert:", msg);
    return true;
  };

  window.confirm = function(msg) {
    console.log("AICTE Bot (MAIN): Suppressed confirm:", msg);
    return true;
  };

  console.log("AICTE Bot: Alerts suppressed at document_start.");
})();
