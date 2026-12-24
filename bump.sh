#!/bin/sh
# เปลี่ยนเลขรุ่นท้ายชื่อไฟล์ เบราว์เซอร์จะได้ไม่ใช้ไฟล์เก่าปนไฟล์ใหม่  รันก่อน commit ทุกครั้งที่แก้ js/css
cd "$(dirname "$0")" && v=$(date -u +%y%m%d%H%M) && sed -i -E "s#(src|href)=\"(config|drive|store|music|view|app|customize|rename|styles|extra)\.(js|css)(\?v=[0-9]+)?\"#\1=\"\2.\3?v=$v\"#g" index.html && sed -i -E "s#import\('\./(chibi|chibi-model)\.js(\?v=[0-9]+)?'\)#import('./\1.js?v=$v')#g" app.js && echo "$v"
