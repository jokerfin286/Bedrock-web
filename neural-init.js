'use strict';
BedrockNeural.install({getNotes:()=>D.notes,refresh:()=>{autoCache=null;if($('search').value)renderFiles();if(view==='graph')draw();else renderBacklinks()}});
