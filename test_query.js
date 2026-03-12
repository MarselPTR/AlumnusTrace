const axios = require('axios');
const cheerio = require('cheerio');

async function testFetch() {
    const query = `"Imelda Azaliya Rahma" UMM`;
    console.log("Searching: " + query);
    try {
        const url = `https://search.yahoo.com/search?p=${encodeURIComponent(query)}`;
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });
        const $ = cheerio.load(response.data);
        const results = [];
        $('.compTitle').each((i, el) => {
            const titleElement = $(el).find('a');
            const title = titleElement.text().trim();
            const urlAsli = titleElement.attr('href');
            const snip = $(el).parent().find('.compText').text().trim() || $(el).parent().text().trim();
            if(title && !title.toLowerCase().includes('searches related')) {
                results.push({title, snip, urlAsli});
            }
        });
        console.log("Results found:", results.length);
        console.log(results);
    } catch(e) {
        console.error(e.message);
    }
}
testFetch();
