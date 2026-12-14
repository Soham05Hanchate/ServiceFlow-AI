import {db} from '../database/db.js';

export function getPriceEstimate(serviceId){
 const service=db.prepare('SELECT id,name,base_price,min_price,max_price,duration_minutes FROM services WHERE id=? AND is_active=1').get(Number(serviceId));
 if(!service)throw Object.assign(new Error('Service not found or inactive'),{status:404});
 return {serviceId:service.id,serviceName:service.name,basePrice:service.base_price,minPrice:service.min_price,maxPrice:service.max_price,durationMinutes:service.duration_minutes};
}
export function formatPriceRange(estimate){return `₹${estimate.minPrice.toLocaleString('en-IN')}–₹${estimate.maxPrice.toLocaleString('en-IN')}`;}
