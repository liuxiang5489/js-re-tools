var a = 1;
if (false) {
  console.log('dead code');
} else {
  console.log('alive');
}
if (true) {
  console.log('always runs');
}
return;
console.log('unreachable');
