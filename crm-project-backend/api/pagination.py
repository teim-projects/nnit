from rest_framework.pagination import PageNumberPagination

class StaffPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100

    def get_page_size(self, request):
        if self.page_size_query_param not in request.query_params and 'limit' in request.query_params:
            try:
                limit_val = int(request.query_params['limit'])
                if limit_val > 0:
                    return min(limit_val, self.max_page_size)
            except (TypeError, ValueError):
                pass
        return super().get_page_size(request)

class StandardPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 10000

    def get_page_size(self, request):
        if self.page_size_query_param not in request.query_params and 'limit' in request.query_params:
            try:
                limit_val = int(request.query_params['limit'])
                if limit_val > 0:
                    return min(limit_val, self.max_page_size)
            except (TypeError, ValueError):
                pass
        return super().get_page_size(request)
