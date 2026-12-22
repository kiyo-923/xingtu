const http = require('http');

// 登录 demo
const loginData = JSON.stringify({ account: 'demo', password: 'demo123' });
const loginReq = http.request({ host: 'localhost', port: 3000, path: '/api/auth/login', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': loginData.length } }, (res) => {
  let body = ''; res.on('data', d => body += d); res.on('end', () => {
    let token; try { token = JSON.parse(body).data.token; } catch(e) { console.log('LOGIN FAIL:', body); return; }
    console.log('TOKEN:', token?.slice(0, 20) + '...');

    // active 接口
    const activeReq = http.request({ host: 'localhost', port: 3000, path: '/api/announcements/active', method: 'GET', headers: { 'Authorization': 'Bearer ' + token } }, (r) => {
      let b = ''; r.on('data', d => b += d); r.on('end', () => {
        console.log('ACTIVE:', b);
        const parsed = JSON.parse(b);
        parsed.data.list.forEach(a => {
          console.log(`  [${a.id}] forceRead=${a.forceRead}(${typeof a.forceRead}) _isRead=${a._isRead}(${typeof a._isRead}) title="${a.title}"`);
        });
        console.log('  maintenance=', parsed.data.maintenance, 'forceReadCount=', parsed.data.forceReadCount);
      });
    });
    activeReq.end();
  });
});
loginReq.write(loginData); loginReq.end();
