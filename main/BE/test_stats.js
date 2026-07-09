async function test() {
    try {
        const loginRes = await fetch('http://localhost:3000/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'tai', password: '123' })
        });
        const loginData = await loginRes.json();
        const token = loginData.access_token;

        const statsRes = await fetch('http://localhost:3000/dashboard/stats', {
            headers: { Authorization: `Bearer ${token}` }
        });
        const statsData = await statsRes.json();
        console.log(statsData);
    } catch (e) {
        console.error(e);
    }
}
test();
