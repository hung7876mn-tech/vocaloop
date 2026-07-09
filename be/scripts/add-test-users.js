/**
 * Script to add test users for friendship testing
 * Run: node scripts/add-test-users.js
 */

const { Client } = require('pg');

async function addTestUsers() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'postgres',
    database: 'vocabulary_db',
  });

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Check if users exist
    const existingUsers = await client.query('SELECT id, username FROM users');
    console.log(`\n📊 Current users: ${existingUsers.rows.length}`);
    existingUsers.rows.forEach(u => console.log(`  - ID: ${u.id}, Username: ${u.username}`));

    // Add test users
    const testUsers = [
      { username: 'testuser1', email: 'test1@test.com', password: 'hashedpassword1' },
      { username: 'testuser2', email: 'test2@test.com', password: 'hashedpassword2' },
      { username: 'testuser3', email: 'test3@test.com', password: 'hashedpassword3' },
    ];

    for (const user of testUsers) {
      try {
        const result = await client.query(
          `INSERT INTO users (username, email, password, "createdAt", "updatedAt") 
           VALUES ($1, $2, $3, NOW(), NOW()) 
           RETURNING id, username`,
          [user.username, user.email, user.password]
        );
        console.log(`✅ Created user: ID ${result.rows[0].id}, Username: ${result.rows[0].username}`);
      } catch (err) {
        if (err.code === '23505') {
          console.log(`⚠️  User ${user.username} already exists`);
        } else {
          throw err;
        }
      }
    }

    // Show final user list
    const finalUsers = await client.query('SELECT id, username FROM users ORDER BY id');
    console.log(`\n📊 Final users: ${finalUsers.rows.length}`);
    finalUsers.rows.forEach(u => console.log(`  - ID: ${u.id}, Username: ${u.username}`));

    console.log('\n✅ Done! You can now search for these users in the app.');
    console.log('💡 Tip: Try searching for ID 2, 3, or 4 to test friendship features.');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

addTestUsers();
