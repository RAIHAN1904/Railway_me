




const valid = await fetch ('https://test-project-production-88cc.up.railway.app/api/create-trx', {
    method: 'POST',
    headers: {'content-type': 'application/json', 'apikey': "13acc245-b584-4767-b80a-5c9a1fe9d71e"},
    body: JSON.stringify ({
      accountid: 5,
      amount: 50
    })
  });
  
const data = await valid.json();
console.log(data);