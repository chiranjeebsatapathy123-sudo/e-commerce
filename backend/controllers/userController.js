const { CartItem, WishlistItem, Product } = require('../models');

const getCart = async (req, res) => {
  try {
    const cartItems = await CartItem.findAll({
      where: { UserId: req.user.id },
      include: [Product]
    });

    const formattedCart = cartItems
      .filter((item) => item.Product)
      .map((item) => ({
        ...item.Product.toJSON(),
        quantity: item.quantity
      }));

    res.json(formattedCart);
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: error.message } });
  }
};

const syncCart = async (req, res) => {
  try {
    const { cart } = req.body;

    await CartItem.destroy({ where: { UserId: req.user.id } });

    if (Array.isArray(cart) && cart.length > 0) {
      const candidateIds = [...new Set(cart.map((item) => Number(item.id)).filter(Boolean))];
      const existingProducts = await Product.findAll({
        where: { id: candidateIds },
        attributes: ['id']
      });
      const validIds = new Set(existingProducts.map((p) => p.id));

      const itemsToCreate = cart
        .filter((item) => validIds.has(Number(item.id)))
        .map((item) => ({
          UserId: req.user.id,
          ProductId: Number(item.id),
          quantity: Math.max(1, Number(item.quantity) || 1)
        }));

      if (itemsToCreate.length > 0) {
        await CartItem.bulkCreate(itemsToCreate);
      }
    }

    res.json({ success: true, message: 'Cart synchronized' });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: error.message } });
  }
};

const getWishlist = async (req, res) => {
  try {
    const wishlistItems = await WishlistItem.findAll({
      where: { UserId: req.user.id },
      include: [Product]
    });

    const formattedWishlist = wishlistItems
      .filter((item) => item.Product)
      .map((item) => item.Product.toJSON());

    res.json(formattedWishlist);
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: error.message } });
  }
};

const syncWishlist = async (req, res) => {
  try {
    const { wishlist } = req.body;

    await WishlistItem.destroy({ where: { UserId: req.user.id } });

    if (Array.isArray(wishlist) && wishlist.length > 0) {
      const candidateIds = [...new Set(wishlist.map((item) => Number(item.id)).filter(Boolean))];
      const existingProducts = await Product.findAll({
        where: { id: candidateIds },
        attributes: ['id']
      });
      const validIds = new Set(existingProducts.map((p) => p.id));

      const itemsToCreate = wishlist
        .filter((item) => validIds.has(Number(item.id)))
        .map((item) => ({
          UserId: req.user.id,
          ProductId: Number(item.id)
        }));

      if (itemsToCreate.length > 0) {
        await WishlistItem.bulkCreate(itemsToCreate);
      }
    }

    res.json({ success: true, message: 'Wishlist synchronized' });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: error.message } });
  }
};

module.exports = { getCart, syncCart, getWishlist, syncWishlist };
