# Carrying System Implementation

The carrying system allows pieces to carry objects (represented by pieceTypeIds) in their metadata. This system provides three main commands: `AddCarriedObject`, `RemoveCarriedObject`, and `TransferCarriedObjects`.

## Features

- **AddCarriedObject**: Adds a pieceTypeId to a piece's carried objects array
- **RemoveCarriedObject**: Removes the first occurrence of a pieceTypeId from a piece's carried objects array
- **TransferCarriedObjects**: Transfers all carried objects from one piece to another (automatically used during captures)
- **Metadata Integration**: Carried objects are stored in the piece's metadata field
- **Error Handling**: Graceful handling of missing pieces, missing parameters, and invalid operations

## Usage Examples

### Basic Effect Configuration

```json
{
  "id": "pickup_sword_effect",
  "name": "Pick Up Sword",
  "trigger": {
    "event": "OnMove",
    "condition": {
      "targetSquare": "e4"
    }
  },
  "commands": [
    {
      "command": "AddCarriedObject",
      "params": {
        "piece": "source_piece",
        "pieceType": "sword"
      }
    }
  ]
}
```

### Drop Object Effect

```json
{
  "id": "drop_sword_effect",
  "name": "Drop Sword",
  "trigger": {
    "event": "OnMove"
  },
  "commands": [
    {
      "command": "RemoveCarriedObject",
      "params": {
        "piece": "source_piece",
        "pieceType": "sword"
      }
    }
  ]
}
```

### Conditional Carrying Effect

```json
{
  "id": "conditional_pickup",
  "name": "Conditional Pickup",
  "trigger": {
    "event": "OnMove",
    "condition": {
      "hasCarriedObject": "sword"
    }
  },
  "commands": [
    {
      "command": "AddCarriedObject",
      "params": {
        "piece": "source_piece",
        "pieceType": "shield"
      }
    }
  ]
}
```

### Transfer Carried Objects Effect

```json
{
  "id": "transfer_objects",
  "name": "Transfer Objects",
  "trigger": {
    "event": "OnCapture"
  },
  "commands": [
    {
      "command": "TransferCarriedObjects",
      "params": {
        "fromPiece": "target_piece",
        "toPiece": "source_piece"
      }
    }
  ]
}
```

**Note**: The TransferCarriedObjects command is automatically executed during captures, so this effect is optional but can be used for additional logic or custom transfer behavior.

## Command Parameters

### AddCarriedObject

- `piece` (optional): The piece to add the object to. Defaults to "source_piece"
- `pieceType` (required): The pieceTypeId of the object to carry

### RemoveCarriedObject

- `piece` (optional): The piece to remove the object from. Defaults to "source_piece"
- `pieceType` (required): The pieceTypeId of the object to remove

### TransferCarriedObjects

- `fromPiece` (optional): The piece to transfer objects from. Defaults to "target_piece"
- `toPiece` (optional): The piece to transfer objects to. Defaults to "source_piece"

**Note**: This command is automatically executed during captures to transfer all carried objects from the captured piece to the capturing piece.

## Data Structure

Carried objects are stored in the piece's metadata:

```typescript
interface Piece {
  id: string;
  name: string;
  type: string;
  metadata?: {
    carriedObjects?: string[]; // Array of pieceTypeIds being carried
    [key: string]: any;
  };
}
```

## Error Handling

The system handles various error conditions gracefully:

- **Missing Piece**: Warns when the specified piece cannot be found
- **Missing pieceType**: Warns when no pieceType is specified
- **No Carried Objects**: Warns when trying to remove from a piece with no carried objects
- **Object Not Found**: Warns when trying to remove an object the piece isn't carrying

## Testing

The implementation includes comprehensive tests covering:

- Adding single and multiple objects
- Removing objects (first occurrence)
- Transferring all carried objects between pieces
- Automatic transfer during captures
- Error handling for all edge cases
- Integration scenarios with multiple objects of the same type

Run tests with:

```bash
pnpm test CarryingSystem.test.ts
```
