window.addEventListener('error', function(e) {
  var bar = document.getElementById('errorBar');
  if (bar) {
    bar.style.display = 'block';
    bar.textContent = 'Error: ' + e.message + ' (line ' + e.lineno + ')';
  }
});


