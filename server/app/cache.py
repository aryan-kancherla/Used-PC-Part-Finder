import json, redis
from app.config import REDIS_URL

redis_cache  = redis.from_url(REDIS_URL, decode_responses = True)

def cache_get(key: str): #Deserialize, as Redis gives us a string and we have to turn it back into a Python object
    raw_cache_data = redis_cache.get(key)

    if raw_cache_data == None:
        return None # then in search_listings I will check if the response is None, in which I will then do an actual live search
    
    json_output = json.loads(raw_cache_data)
    return json_output



def cache_set(key: str, value, ttl_seconds: int): #Serialize, as we need to turn the Python object into a string to store in Redis
    value_json_to_string = json.dumps(value)
    redis_cache.set(key, value_json_to_string, ex=ttl_seconds)

def classification_key(product_id: str, item_id: str) -> str:
    return f"match:{product_id}:{item_id}"