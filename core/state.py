import json
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import SavedState
@api_view(["GET","PUT"])
def state(request,token):
    if request.method=="PUT":
        if not isinstance(request.data,dict) or len(json.dumps(request.data))>20000:
            return Response({"error":"Send a JSON object under 20 KB."},status=400)
        SavedState.objects.update_or_create(token=token,defaults={"data":request.data})
        return Response(request.data)
    row=SavedState.objects.filter(token=token).first()
    return Response(row.data) if row else Response({"error":"Nothing saved yet."},status=404)
