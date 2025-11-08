const { program } = require('commander');
const http = require('http');
const fs = require('fs');
const fsPromises = require('fs').promises;
const path = require('path');
const superagent = require('superagent');

program
    .requiredOption('-h, --host <address>', 'host address')
    .requiredOption('-p, --port <number>', 'server port')
    .requiredOption('-c, --cache <path>', 'path to cache directory')

program.parse();
const options = program.opts();

const dir = `./${options.cache}`;
if (!fs.existsSync(dir))
    fs.mkdirSync(dir);

const origin = `http://${options.host}:${options.port}`;

const getCodeFromUrl = url => url.replace('/', '');

const server = http.createServer(async (req, res) => {
    const code = getCodeFromUrl(req.url);
    const filePath = path.join(dir, `${code}.jpg`);

    if (req.method === 'GET') {
        try {
            const img = await fsPromises.readFile(filePath);
            res.writeHead(200, { 'Content-Type': 'image/jpeg' });
            res.end(img);
        } catch {
            try {
                const catRes = await superagent.get(`https://http.cat/${code}`);
                const imgBuffer = catRes.body;

                await fsPromises.writeFile(filePath, imgBuffer);
                res.writeHead(200, { 'Content-Type': 'image/jpeg' });
                res.end(imgBuffer);
            } catch {
                res.writeHead(404);
                res.end();
            };
        };
        return;
    };

    if (req.method === 'PUT') {
        const buffers = [];
        req.on('data', chunk => buffers.push(chunk));
        req.on('end', async () => {
            await fsPromises.writeFile(filePath, Buffer.concat(buffers));
            res.writeHead(201);
            res.end();
        });
        return;
    };

    if (req.method === 'DELETE') {
        try {
            await fsPromises.unlink(filePath);
            res.writeHead(200);
            res.end();
        } catch {
            res.writeHead(404);
            res.end();
        };
        return;
    };

    res.writeHead(405);
    res.end();
});

server.listen(options.port, options.host, () => {
    console.log(`Server running at ${origin}/`);
});