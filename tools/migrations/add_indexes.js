const db = require('../../backend/config/db');

async function run() {
  try {
    // Helper to add index if it doesn't exist
    const addIndex = async (indexName, sql) => {
      try {
        await db.promise().query(sql);
        console.log(`Successfully added index: ${indexName}`);
      } catch (err) {
        if (err.code === 'ER_DUP_KEYNAME') {
          console.log(`Index ${indexName} already exists.`);
        } else {
          console.error(`Error adding index ${indexName}:`, err);
        }
      }
    };

    await addIndex('idx_notifications_recipient', 
      'CREATE INDEX idx_notifications_recipient ON notifications (recipient_id)'
    );

    await addIndex('idx_notifications_unread', 
      'CREATE INDEX idx_notifications_unread ON notifications (recipient_id, is_read)'
    );

    await addIndex('idx_notifications_created', 
      'CREATE INDEX idx_notifications_created ON notifications (created_at)'
    );

  } catch (err) {
    console.error("General error adding indexes:", err);
  } finally {
    db.end();
  }
}

run();
