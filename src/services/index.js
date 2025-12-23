/**
 * Services Index
 * Exports all service modules from a single entry point.
 */

const authService = require("./auth-service");
const vendorService = require("./vendor-service");
const walletService = require("./wallet-service");
const cartService = require("./cart-service");
const orderService = require("./order-service");
const messengerService = require("./messenger-service");
const notificationService = require("./notification-service");

module.exports = {
  authService,
  vendorService,
  walletService,
  cartService,
  orderService,
  messengerService,
  notificationService,
};
