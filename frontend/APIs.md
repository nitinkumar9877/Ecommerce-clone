http://localhost:2222/api/auth/register DONE
http://localhost:2222/api/auth/register/seller DONE
http://localhost:2222/api/auth/register/admin DONE
http://localhost:2222/api/auth/login DONE
http://localhost:2222/api/auth/logout DONE
http://localhost:2222/api/auth/gen-new-access-token DONE
http://localhost:2222/api/auth/reset-password
http://localhost:2222/api/auth/me
<!-- ALl of these three api for the forget password with otp --> DONE
http://localhost:2222/api/auth/send-otp DONE
http://localhost:2222/api/auth/verify-otp DONE
http://localhost:2222/api/auth/generate-new-password DONE

post http://localhost:2222/api/header DONE <!-- admin only -->
Get http://localhost:2222/api/header DONE <!-- for all but we mainly use for home page header design -->

http://localhost:2222/api/banner/create-banner <!-- by admin only --> <!-- post -->
http://localhost:2222/api/banner/all-banners <!-- by admin only --> <!-- get -->
http://localhost:2222/api/banner/update-banner-content/:id DONE <!-- by admin only --> <!-- patch -->
http://localhost:2222/api/banner/update-banner-image/:id DONE <!-- by admin only --> <!-- patch -->
http://localhost:2222/api/banner/delete-banner/:id DONE <!-- by admin only --> <!-- delete -->
http://localhost:2222/api/banner <!-- get by all but we will use these for the home page only because it will return only active banners --> <!-- get -->

http://localhost:2222/api/categories/create-category DONE ADMIN
http://localhost:2222/api/categories/delete-category/:id DONE Admin
http://localhost:2222/api/categories DONE and ALSO PENDING AnyOne
http://localhost:2222/api/categories/all-product-by-category/:categoryId <!-- for seller account owner only -->
http://localhost:2222/api/categories/product-by-category/:categoryId <!-- anyone can use because it will return only active products -->

http://localhost:2222/api/products/create-product DONE <!-- create by seller only -->
http://localhost:2222/api/products DONE for homepage and shop page
http://localhost:2222/api/products/:id/update-product-content DONE <!-- by seller only -->
http://localhost:2222/api/products/:id/update-product-image DONE <!-- by seller only -->
http://localhost:2222/api/products/:id/delete-product DONE Seller only

http://localhost:2222/api/seller/any/:id  <!-- get by seller account owner or admin only -->
http://localhost:2222/api/seller/:id  <!-- get by anyine and it fetch the seller profile -->
http://localhost:2222/api/seller/products  <!-- seller get their own products -->
http://localhost:2222/api/seller/product/toggal-activation/:id  <!-- only seller change change the activation of the products -->
http://localhost:2222/api/seller/active-products/:userId  <!-- only active products is fetching and it is use by anyone -->

http://localhost:2222/api/admin/get-all-sellers admin only
http://localhost:2222/api/admin/get-seller/:id only admin or seller account owner can access these
http://localhost:2222/api/admin/update-seller-approval/:id By admin only

http://localhost:2222/api/products/:id  <!-- for customer it will return only active product and approve and active seller product -->
http://localhost:2222/api/wishlist/isProductInWishList/:id <!-- use login customer and :id is product id -->
http://localhost:2222/api/wishlist/getAll <!-- fetch the wishlist product by the login customer and return only those product which is active and their seller is active and approved  -->


http://localhost:2222/api/customer/order/cod <!-- in these only customer create the new order and these is Cash on delivery-->
http://localhost:2222/api/customer/order <!-- get the all order of the login customer -->
http://localhost:2222/api/customer/order/:orderId  <!-- The login customer get the selected order by using the category -->
http://localhost:2222/api/customer/order/:orderId/cancel  <!-- only placed orders are allow to cancel and the login customer only cancel their orders -->
http://localhost:2222/api/customer/order/cancelled  <!-- get all cancel orders of the login customer -->
http://localhost:2222/api/customer/order/completed  <!-- get all completed orders of the login customer -->
http://localhost:2222/api/seller/order <!-- get all orders of the login seller and it can access by the seller only -->
http://localhost:2222/api/seller/order/cancelled  <!-- get all cancalled orders of the login seller -->
http://localhost:2222/api/seller/order/completed <!-- get only completed order of the login seller -->
http://localhost:2222/api/seller/order/pending-confirmation <!-- GET only placed orders awaiting confirmation for the login seller -->
http://localhost:2222/api/seller/order/confirmed/:orderId  <!-- PATCH: only placed order can be confirmed by its product's login seller -->
http://localhost:2222/api/seller/order/:orderId  <!-- GET order by ID only if it belongs to the login seller -->
http://localhost:2222/api/seller/order/complete-processing-step/:orderID  <!-- PATCH: move confirmed order to processing -->
http://localhost:2222/api/seller/order/get-complete-delivery  <!-- GET completed deliveries of the login seller -->
http://localhost:2222/api/seller/order/returned  <!-- GET returned orders of the login seller -->

Seller order actions require a valid access token and seller role. Status changes also verify
that the order contains the seller's product and is in the expected prior state.


http://localhost:2222/api/customer/order/stripe-webhook/checkOut <!-- Customer create order using Stripe; response.payment.url is the hosted checkout URL. Success and cancellation return to /order/success and /order/cancel. -->

## Frontend integration notes

- The shared Axios client reads `NEXT_PUBLIC_API_URL`, normalizes the base URL with a trailing
  slash, sends HTTP-only-cookie credentials, applies access tokens for protected requests, and
  deduplicates automatic refresh operations.
- Authentication endpoints, logout, and refresh endpoints are matched by exact API path rather
  than substring matching.
- COD and Stripe checkout requests include an `X-Idempotency-Key` header.
- Access tokens are never written to browser storage.
- Cart product snapshots are stored in localStorage only for UX persistence; checkout is based
  on product IDs and quantities and the backend calculates the authoritative order total.