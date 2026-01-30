const express = require('express');
const bodyParser = require('body-parser');
const crypto = require('crypto');

const db = require('./db/mysql');
const sheetToDb = require('./sync/sheetToDb');
const dbToSheet = require('./sync/dbToSheet');
const sheetPoller = require('./sync/sheetPoller');

const app = express();
const PORT = 3000;

app.use((req, res, next) => {
    next();
});

app.use(bodyParser.json({ limit: '10mb' }));


app.get('/health', async (req, res) => {
    try {
        await db.healthCheck();
        res.json({ status: 'ok', db: 'connected' });
    } catch (err) {
        res.status(500).json({ status: 'fail', error: err.message });
    }
});


app.post('/create', async (req, res) => {
    try {
        const { name, email } = req.body;

        if (!name || !email) {
            return res.status(400).json({ error: 'name and email required' });
        }

        const rowId = crypto.randomUUID();

        await db.query(
            `INSERT INTO users (name, email, _row_id, _version)
       VALUES (?, ?, ?, 1)`,
            [name, email, rowId]
        );

        console.log(`Created row: ${rowId}`);
        res.json({
            status: 'created',
            _row_id: rowId
        });
    } catch (err) {
        console.error('Create error:', err.message);
        res.status(500).json({ error: 'row creation failed' });
    }
});


app.post('/sync/sheet', async (req, res) => {
    console.log('Received webhook from Sheet:', JSON.stringify(req.body, null, 2));

    try {
        if (!req.body._row_id) {
            console.warn('Sheet row without _row_id ignored');
            return res.json({
                status: 'ignored',
                reason: '_row_id missing'
            });
        }

        const result = await sheetToDb(req.body);
        console.log('🔄 Sync result:', result);
        res.json({ status: 'ok', result });
    } catch (err) {
        console.error('Sheet → DB sync error:', err.message);
        res.status(500).json({ status: 'error', message: err.message });
    }
});


app.post('/sync/db', async (req, res) => {
    try {
        await dbToSheet();
        res.json({ status: 'ok', message: 'DB synced to Sheet' });
    } catch (err) {
        console.error('DB → Sheet sync error:', err.message);
        res.status(500).json({ status: 'error', message: err.message });
    }
});


app.post('/sync/force-pull', async (req, res) => {
    try {
        await sheetPoller();
        res.json({ status: 'ok', message: 'Sheet poll triggered' });
    } catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});


setInterval(async () => {
    try {
        await dbToSheet();
    } catch (err) {
        console.error('Poller error:', err.message);
    }
}, 3000);


setInterval(async () => {
    await sheetPoller();
}, 5000);



app.listen(PORT, () => {
    console.log(`Sync server running on http://localhost:${PORT}`);
});
