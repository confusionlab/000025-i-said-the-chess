## Currently Verified Triggers and Commands

### Triggers

- `OnCapture` - Triggered when a piece captures another piece
- `OnCaptured` - Triggered when a piece is captured

### Commands

- `TransformPiece` - Transforms a piece to a new type (preserves instance ID by default)
- `SendMessage` - Sends a message to console (use `toConsole: true`)
- `AddCarriedObject` - Adds an object to a piece's carried objects
- `RemoveCarriedObject` - Removes an object from a piece's carried objects

# Transform Capturing Piece when captured

{
"id": "transform_capturing_piece",
"name": "Transform Capturing Piece",
"trigger": {
"event": "OnCaptured"
},
"commands": [
{
"command": "TransformPiece",
"params": {
"piece": "source_piece",
"newType": "js73s7js1fnqzxzx96szpxa17x7r4fb6",
"preserveInstance": true
}
}
],
"priority": 100
}

# Transform Capturing Piece when capturing

{
"id": "transform_capturing_piece",
"name": "Transform Capturing Piece",
"trigger": {
"event": "OnCapture"
},
"commands": [
{
"command": "TransformPiece",
"params": {
"piece": "source_piece",
"newType": "js73s7js1fnqzxzx96szpxa17x7r4fb6",
"preserveInstance": true
}
}
],
"priority": 100
}

# For object, when captured, add myself to the capturing piece

{
commands: [
{
command: "AddCarriedObject",
params: {
object: "captured_piece",
piece: "capturing_piece",
sourceSquare: "capture_location",
},
},
{
command: "SendMessage",
params: { message: "🐟 Picked up treasure chest!" },
},
],
id: "treasure_pickup",
name: "Pick Up Treasure",
priority: 100,
trigger: {
event: "OnCaptured",
condition: { targetPieceIsObject: true },
},
}
