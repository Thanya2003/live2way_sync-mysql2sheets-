// sync/sheetPoller.js
const db = require('../db/mysql');
const sheets = require('../sheets/sheetsClient');
const sheetToDb = require('./sheetToDb');
const crypto = require('crypto');

const SHEET_RANGE_HEADERS = 'A1:Z1';
const SHEET_RANGE_ROWS = 'A2:Z';

function getColLetter(index) {

    if (index > 25) return 'Z'; 
    return String.fromCharCode(65 + index);
}

async function pollSheet() {

    try {
        const headerRows = await sheets.getSheetData(SHEET_RANGE_HEADERS);
        if (!headerRows || headerRows.length === 0) return;
        const headers = headerRows[0];

        const idColIndex = headers.indexOf('_row_id');
        const versionColIndex = headers.indexOf('_version');

        const rows = await sheets.getSheetData(SHEET_RANGE_ROWS);
        if (!rows || rows.length === 0) return;

        for (let i = 0; i < rows.length; i++) {
            const rowData = rows[i];
            const sheetRowIndex = i + 2; 

            const rowObj = {};
            headers.forEach((h, idx) => {
                rowObj[h] = rowData[idx];
            });

            if (!rowObj._row_id && (rowObj.name || rowObj.email)) {
                console.log(`Found new row at line ${sheetRowIndex}`);
                await handleNewRow(rowObj, sheetRowIndex, idColIndex, versionColIndex);
                continue;
            }

            if (rowObj._row_id) {
                const result = await sheetToDb(rowObj);
                if (result.action !== 'skipped') {
                    console.log(`Updated from Poller: ${result.action}`);
                }
            }
        }

    } catch (err) {
        console.error('Sheet Polling Error:', err.message);
    }
}

async function handleNewRow(rowObj, rowIndex, idColIndex, versionColIndex) {
    const newId = crypto.randomUUID();

    try {
        await db.query(
            `INSERT INTO users (name, email, _row_id, _version)
       VALUES (?, ?, ?, 1)`,
            [rowObj.name || '', rowObj.email || '', newId]
        );

        console.log(`Created DB row for line ${rowIndex}: ${newId}`);


        if (idColIndex !== -1) {
            const cell = `${getColLetter(idColIndex)}${rowIndex}`;
            await sheets.updateRow(cell, [newId]);
        }

        if (versionColIndex !== -1) {
            const cell = `${getColLetter(versionColIndex)}${rowIndex}`;
            await sheets.updateRow(cell, [1]);
        }

    } catch (err) {
        console.error('Failed to process new row:', err.message);
    }
}

module.exports = pollSheet;
