# Workflow API 文件 v1

## 基本資訊

- Base URL: `https://wfapi.com/v1` g
- 認證方式: Bearer Token (JWT)

## 取得使用者列表

- **Method:** GET
- **URL:** `/login`
- **描述:** 登入

### Request

- **Headers**
  - Authorization: `Bearer <token>`
- **Query**
  - `page` (int, 選填) → 分頁數，預設 1
  - `pageSize` (int, 選填) → 每頁筆數，預設 10

### Response

#### 200 成功

```json
{
  "data": [
    { "id": 1, "name": "John Doe", "email": "john@example.com" },
    { "id": 2, "name": "Jane Doe", "email": "jane@example.com" }
  ],
  "page": 1,
  "pageSize": 10,
  "total": 50
}
```
