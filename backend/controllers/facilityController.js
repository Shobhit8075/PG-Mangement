const Facility = require('../models/Facility');

const getFacilities = async (req, res, next) => {
  try {
    const facilities = await Facility.find({
      adminId: req.adminId,
      isActive: { $ne: false },
    })
      .sort({ name: 1 })
      .select('name isActive createdAt')
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Facilities fetched successfully',
      data: {
        facilities: facilities.map((item) => ({
          id: item._id,
          name: item.name,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const createFacility = async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    if (name.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Facility name must be at least 2 characters.',
      });
    }

    const facility = await Facility.create({
      adminId: req.adminId,
      name,
    });

    return res.status(201).json({
      success: true,
      message: 'Facility created successfully',
      data: {
        facility: {
          id: facility._id,
          name: facility.name,
        },
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Facility with this name already exists.',
      });
    }
    return next(error);
  }
};

module.exports = {
  getFacilities,
  createFacility,
};
