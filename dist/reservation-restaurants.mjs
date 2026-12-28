export const defaultBookingRestaurant='myeongga';
export const bookingRestaurants=Object.freeze({
 myeongga:{ko:'명가',en:'Myeong Ga',th:'เมียงกา'},
 gaborae:{ko:'가보래',en:'Gaborae',th:'กาโบแร'},
 dongi:{ko:'동이',en:'Dongi',th:'ทงอี'},
});
export const bookingRestaurantLabels={ko:'식당',en:'Restaurant',th:'ร้านอาหาร'};
export const validBookingRestaurant=id=>typeof id==='string'&&Object.hasOwn(bookingRestaurants,id);
export function bookingRestaurantName(id,language='ko'){
 const names=bookingRestaurants[validBookingRestaurant(id)?id:defaultBookingRestaurant];
 return names[language]||names.ko;
}
