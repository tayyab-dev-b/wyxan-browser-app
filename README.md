@"
MONGODB_URI=mongodb://127.0.0.1:27017/wyxan
PORT=3001
"@ | Set-Content -Encoding utf8 api\.env

Copy-Item api\.env api\.env.example

@"
node_modules/
.env
dist/
.next/
"@ | Set-Content -Encoding utf8 .gitignore

@"
# Wyxan - Small Web Browser

## Seed
cd api
npm run seed

## API
cd api
npm install
npm run start:dev

## Web
cd web
npm install
npm run dev
"@ | Set-Content -Encoding utf8 README.md
