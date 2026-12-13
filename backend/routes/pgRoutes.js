const express = require('express');
const { createPG, getAllPGs, getPGDetails } = require('../controllers/pgController');
const {
  getPGRooms,
  getRoomDetails,
  createSingleRoom,
  createMultipleRooms,
  updateRoom,
  deleteRoom,
} = require('../controllers/roomController');
const { protectAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protectAdmin);

router.get('/', getAllPGs);
router.post('/', createPG);
router.get('/:idOrSlug', getPGDetails);

// PG-scoped Room Creation & Management routes
router.get('/:idOrSlug/rooms', getPGRooms);
router.post('/:idOrSlug/rooms', createSingleRoom);
router.post('/:idOrSlug/rooms/bulk', createMultipleRooms);
router.get('/:idOrSlug/rooms/:roomId', getRoomDetails);
router.put('/:idOrSlug/rooms/:roomId', updateRoom);
router.delete('/:idOrSlug/rooms/:roomId', deleteRoom);

module.exports = router;
