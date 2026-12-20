const fs = require('fs');
const sharp = require('sharp');
(async () => {
  fs.mkdirSync('assets/web', {recursive:true});
  for (const [id,width,quality,preview] of [
    ['hero',1200,80,224],['gallery',990,76,246],['stories',960,75,180],
    ['legends',740,72,160],['mystic',740,72,160]
  ]) {
    const encode = (width,quality,name) => sharp('assets/'+id+'.webp').resize({width,withoutEnlargement:true})
      .webp({quality,effort:5}).toFile('assets/web/'+name+'.webp');
    console.log(id,(await encode(width,quality,id)).size,(await encode(preview,39,id+'-preview')).size);
  }
})();
