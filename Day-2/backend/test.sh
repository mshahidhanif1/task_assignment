
# Start the API first (npm run dev), then run: bash test.sh
URL=http://localhost:3000
JSON='Content-Type: application/json'

echo "1. Create a part with category Lamps and barcode 00118156"
curl -s -X POST $URL/parts -H "$JSON" \
  -d '{"sku":"LMP-001","title":"Desk lamp","price":25,"storeCategory":"Lamps","barcode":"00118156","shelf":"A-1"}'
echo; echo

echo "2. Update only the shelf"
curl -s -X PATCH $URL/barcodes/00118156 -H "$JSON" -d '{"shelf":"B-7"}'
echo; echo

echo "3. Read the part back"
curl -s $URL/parts/HOM-LMP-01
echo