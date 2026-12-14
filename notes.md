### DAY1 ###
## fucntion ##
async function updateBarcode(id, data) {
  if (!data.productId) data.productId = null;
  data.status = data.productId ? "attached" : "not attached";
  await Barcode.updateOne({ _id: id }, { $set: data });
}
## q1 ##
Why does this save remove the link to the part?
the save function treats the product id as null. it shouldnt behave like that it should remember which barcode was updated for which part(that would be the productid)

Since MongoDB uses (set), it updates the existing productId field to null.it shouldnt behave like that it should remeber which barcode was updated for which part(that would be the productid)
The form sends productId: null even when only the shelf changes, and the function saves that null over the existing ID and marks the barcode "not attached".

## q2 ##
What would you change in the function, and what would you change in the form?
stop assigning the null to the productId when it is missing or undefined .
it should only update the productId when it is included. for this prevention we can use make this changes 
and remove the null line
if (data.productId !== undefined) {
    data.status = data.productId ? "attached" : "not attached";
}
## q3 ##
What should the log line contain for a save that only changes the shelf?
console.log("Updating barcode:", {
  barcodeId: id,
  updateData: data
  shelf:data.shelf
});
that will show the payload 

<!-- the oone bug that i worry about would be about the third task it can be done through so many ways for example PASS one leading slash for this instance it was correct because it was only one forward slash if it were double // slashed then it would fail   -->