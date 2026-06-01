const mysql = require('mysql2');

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '#Neeru@#2000',
    database: 'rites_healthcare'
});

module.exports = db;