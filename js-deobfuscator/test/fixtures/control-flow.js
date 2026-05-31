var state = '0';
while (true) {
  switch (state) {
    case '0':
      console.log('step 1');
      state = '1';
      break;
    case '1':
      console.log('step 2');
      state = '2';
      break;
    case '2':
      console.log('step 3');
      state = '3';
      break;
    case '3':
      console.log('done');
      break;
  }
  if (state === '3') break;
}
