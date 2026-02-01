const mysql = require('mysql2/promise');

const connectDB = async () => {
  try {

    const dbConfig = {
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      timezone: 'utc' 
    };

    console.log('Database Configuration:');
    console.log(`  Host: ${dbConfig.host}`);
    console.log(`  User: ${dbConfig.user}`);
    console.log(`  Database: ${dbConfig.database}`);
    console.log('-----------------------------');

    const connection = await mysql.createConnection(dbConfig);

    console.log('Database Connected');

    return connection;
  } catch (error) {
    console.error('Error connecting to the database:', error);
    throw error;
  }
};

module.exports = connectDB;
