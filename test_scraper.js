const axios = require('axios');
const cheerio = require('cheerio');

async function testFetch() {
    const query = "Imelda Azalya Rahma UMM LinkedIn";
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
            let urlAsli = titleElement.attr('href');
            
            // Get snippet. In Yahoo, it's usually in a div with class .compText next to compTitle, or inside the parent.
            const snip = $(el).parent().find('.compText').text().trim() || $(el).parent().text().trim();
            
            if(urlAsli && urlAsli.includes('RU=')) {
                try {
                    const match = urlAsli.match(/RU=([^/]+)/);
                    if(match) urlAsli = decodeURIComponent(match[1]);
                } catch(err) {}
            }

            if(title && !title.toLowerCase().includes('searches related')) {
                results.push({title, url: urlAsli, snip});
            }
        });
        console.log("Results found:", results.length);
        console.log(results);
    } catch(e) {
        console.error(e.message);
    }
}
testFetch();
