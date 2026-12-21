/*
 * Copyright (c) 2020-2021 Snowplow Analytics Ltd. All rights reserved.
 *
 * This program is licensed to you under the Apache License Version 2.0,
 * and you may not use this file except in compliance with the Apache License Version 2.0.
 * You may obtain a copy of the Apache License Version 2.0 at http://www.apache.org/licenses/LICENSE-2.0.
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the Apache License Version 2.0 is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the Apache License Version 2.0 for the specific language governing permissions and limitations there under.
 */


// userCart = [ {itemSku:sku, itemTitle:title, itemPrice: price, itemQuant:quantity},... ]
let userCart = [];

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready);
} else {
    ready();
}

function ready() {
    const removeCartItemButtons = document.getElementsByClassName('btn-remove');
    for (let i = 0; i < removeCartItemButtons.length; i++) {
        let button = removeCartItemButtons[i];
        button.addEventListener('click', removeCartItem);
    }

    const quantityInputs = document.getElementsByClassName('cart-quantity-input');
    for (let i = 0; i < quantityInputs.length; i++) {
        let input = quantityInputs[i];
        input.addEventListener('change', quantityChanged);
    }

    const addToCartButtons = document.getElementsByClassName('shop-item-button');
    for (let i = 0; i < addToCartButtons.length; i++) {
        let button = addToCartButtons[i];
        button.addEventListener('click', addToCartClicked);
    }

    document.getElementsByClassName('btn-purchase')[0].addEventListener('click', toThanks);

}

function removeCartItem(event) {
    const buttonClicked = event.target;
    const cartItem = buttonClicked.parentElement.parentElement;

    const title = cartItem.getElementsByClassName('cart-item-title')[0].innerText;
    const price = cartItem.getElementsByClassName('cart-price cart-column')[0].innerText.replace(/[^\d.-]/g, '');
    const quantity = cartItem.getElementsByClassName('cart-quantity-input')[0].value;
    const sku = cartItem.getElementsByClassName('cart-item-sku')[0].innerText;

    // TRACK cart_action_event (remove)
    window.snowplow('trackSelfDescribingEvent', {
        event: {
            schema: 'iglu:test.example.iglu/cart_action_event/jsonschema/1-0-0',
            data: {
                type: 'remove',
            },
        },
        context: [
            {
                schema: 'iglu:test.example.iglu/product_entity/jsonschema/1-0-0',
                data: {
                    sku: sku,
                    name: title,
                    price: parseFloat(price),
                    quantity: parseInt(quantity)
                }
            }
        ]
    });

    // remove the item also from userCart (assuming there is a single item to be removed)
    remItFromCart(sku, userCart);

    buttonClicked.parentElement.parentElement.remove();

    updateCartTotal();
}

function quantityChanged(event) {
    let input = event.target;
    // whole numbers of at least 1, as the product_entity schema expects
    input.value = Math.max(1, Math.floor(Number(input.value)) || 1);
    updateCartTotal();
}

function addToCartClicked(event) {
    const button = event.target;
    const shopItem = button.parentElement.parentElement.parentElement;
    const title = shopItem.getElementsByClassName('product-title')[0].innerText;

    const price = shopItem.getElementsByClassName('product-price')[0].innerText.replace(/[^\d.-]/g, '');
    const imageSrc = shopItem.getElementsByClassName('product-img')[0].src;

    let quantity = shopItem.getElementsByClassName('cart-quantity-input')[0].value;
    quantity = quantity ? quantity : 1;

    const sku = shopItem.getElementsByClassName('product-sku')[0].innerText;
    const id = shopItem.getElementsByClassName('product-id')[0].innerText;

    addItemToCart(title, price, imageSrc, quantity, sku, id);
    updateCartTotal();
}

function addItemToCart(title, price, imageSrc, quantity, sku, id) {
    const cartRow = document.createElement('div');
    cartRow.classList.add('cart-row');
    const cartItems = document.getElementsByClassName('cart-items')[0];
    const cartItemNames = cartItems.getElementsByClassName('cart-item-title');
    for (let i = 0; i < cartItemNames.length; i++) {
        if (cartItemNames[i].innerText === title) {
            alert('This item is already added to the cart');
            return;
        }
    }
    // static markup only: values from the page are set below as text, never as HTML
    cartRow.innerHTML = `
        <div class="cart-item cart-column">
            <img class="cart-item-image border-img" width="100" height="100" alt="">
            <span class="cart-item-title"></span>
            <span class="cart-item-sku" style="display:none;"></span>
        </div>
        <span class="cart-price cart-column"></span>
        <div class="cart-quantity cart-column">
            <input class="cart-quantity-input" type="number" min="1" step="1">
            <button class="btn btn-remove" type="button">REMOVE</button>
        </div>`;
    cartRow.querySelector('.cart-item-image').src = imageSrc;
    cartRow.querySelector('.cart-item-title').textContent = title;
    cartRow.querySelector('.cart-item-sku').textContent = sku;
    cartRow.querySelector('.cart-price').textContent = `£ ${price}`;
    const quantityInput = cartRow.querySelector('.cart-quantity-input');
    quantityInput.value = quantity ? quantity : 1;
    quantityInput.setAttribute('test-id', `cart-change-quant-${id}`);
    cartRow.querySelector('.btn-remove').setAttribute('test-id', `rem-btn-${id}`);
    cartItems.append(cartRow);
    cartRow.getElementsByClassName('btn-remove')[0].addEventListener('click', removeCartItem);
    cartRow.getElementsByClassName('cart-quantity-input')[0].addEventListener('change', quantityChanged);

    userCart.push({
        itemTitle: title,
        itemPrice: parseFloat(price),
        itemQuant: quantity === "" ? 1 : parseInt(quantity),
        itemSku: sku
    });

    // TRACK cart_action_event (add)
    window.snowplow('trackSelfDescribingEvent', {
        event: {
            schema: 'iglu:test.example.iglu/cart_action_event/jsonschema/1-0-0',
            data: {
                type: 'add',
            },
        },
        context: [
            {
                schema: 'iglu:test.example.iglu/product_entity/jsonschema/1-0-0',
                data: {
                    sku: sku,
                    name: title,
                    price: parseFloat(price),
                    quantity: parseInt(quantity)
                }
            }
        ]
    });
}


function updateCartTotal() {
    const cartItemContainer = document.getElementsByClassName('cart-items')[0];
    const cartRows = cartItemContainer.getElementsByClassName('cart-row');
    let total = 0;
    for (let i = 0; i < cartRows.length; i++) {
        let cartRow = cartRows[i];
        let priceElement = cartRow.getElementsByClassName('cart-price')[0];
        let quantityElement = cartRow.getElementsByClassName('cart-quantity-input')[0];
        let price = parseFloat(priceElement.innerText.replace(/[^\d.-]/g, ''));
        let quantity = quantityElement.value;
        total = total + (price * quantity);

        // also update userCart just in case quantity changed
        let sku = cartRow.getElementsByClassName('cart-item-sku')[0].innerText;
        updateCartQuant(userCart, sku, quantity);
    }
    document.getElementsByClassName('cart-total-price')[0].innerText = '£' + total.toFixed(2);
}

function toThanks() {
    if (userCart.length === 0) {
        alert("No items in your basket");
        return;
    } else {
        // create the contexts array
        let productsContext = [];
        userCart.forEach(function(elt) {
            productsContext.push({
                schema: 'iglu:test.example.iglu/product_entity/jsonschema/1-0-0',
                data: {
                    sku: elt.itemSku,
                    name: elt.itemTitle,
                    price: parseFloat(elt.itemPrice),
                    quantity: parseInt(elt.itemQuant)
                }
            });
        });

        let total = document.getElementsByClassName('cart-total-price')[0].innerText.replace(/[^\d.-]/g, '');

        // TRACK purchase_event
        window.snowplow('trackSelfDescribingEvent', {
            event: {
                schema: 'iglu:test.example.iglu/purchase_event/jsonschema/1-0-0',
                data: {
                    total: parseFloat(total),
                },
            },
            context: productsContext
        });

        window.location.href = '/thanks/';
    }
}

function updateCartQuant(cart, itSku, newQuant) {
    cart.forEach(function(elt) {
        if (itSku === elt.itemSku) {
            elt.itemQuant = parseInt(newQuant);
        }
    });
}

function remItFromCart(itSku, cart) {
    cart.forEach(function(elt, idx) {
        if (itSku === elt.itemSku) {
            cart.splice(idx, 1);
        }
    });
}
