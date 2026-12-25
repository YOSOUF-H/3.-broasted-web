import { describe,it,expect } from 'vitest';
import { calculateCart } from '../lib/pricing';
import type { CartLine, Product } from '../lib/types';
const product:Product={id:'p',category_id:'c',name_ar:'وجبة',name_en:'Meal',description_ar:'',description_en:'',image_url:null,base_price_minor:2000,is_available:true,is_featured:false,sort_order:0,variants:[],add_ons:[]};
describe('cart pricing',()=>{
 it('calculates base price times quantity',()=>{const line:CartLine={key:'1',product,variant:null,addOns:[],removed:[],note:'',quantity:3};expect(calculateCart([line])).toBe(6000)});
 it('includes variant and add-on price',()=>{const line:CartLine={key:'1',product,variant:{id:'v',name_ar:'كبير',name_en:'Large',price_minor:3000,is_available:true},addOns:[{id:'a',name_ar:'صوص',name_en:'Sauce',price_minor:250,is_available:true}],removed:[],note:'',quantity:2};expect(calculateCart([line])).toBe(6500)});
 it('returns zero for an empty cart',()=>expect(calculateCart([])).toBe(0));
});
