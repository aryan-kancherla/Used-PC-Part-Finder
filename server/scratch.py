from app.cache import cache_get, cache_set
cache_set("test", {"hi": "there"}, 60)
print("set worked")
print(cache_get("test"))