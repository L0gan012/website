export const collection = `query Collection($handle:String!, $after:String){
  collection(handle:$handle){
    products(first:8,after:$after,sortKey:COLLECTION_DEFAULT){
      pageInfo{hasNextPage endCursor}
      nodes{
        handle title description
        images(first:6){nodes{url}}
        variants(first:32){pageInfo{hasNextPage endCursor} nodes{
          id title availableForSale price{amount currencyCode} image{url}
        }}
      }
    }
  }
}`;
export const variants = `query Variants($handle:String!, $after:String!){
  product(handle:$handle){ variants(first:100,after:$after){pageInfo{hasNextPage endCursor} nodes{
    id title availableForSale price{amount currencyCode} image{url}
  }}}
}`;
const fields = `
 id checkoutUrl totalQuantity cost{subtotalAmount{amount currencyCode}}
 lines(first:100){pageInfo{hasNextPage} nodes{
   id quantity cost{totalAmount{amount currencyCode}}
   merchandise{... on ProductVariant{id title availableForSale image{url} product{title handle}}}
 }}
`;
export const cart = `query Basket($cartId:ID!){cart(id:$cartId){${fields}}}`;
const result = `{ cart{${fields}} userErrors{message} warnings{message} }`;
export const create = `mutation Create($lines:[CartLineInput!]!){result:cartCreate(input:{lines:$lines})${result}}`;
export const add = `mutation Add($cartId:ID!, $lines:[CartLineInput!]!){result:cartLinesAdd(cartId:$cartId,lines:$lines)${result}}`;
export const update = `mutation Update($cartId:ID!, $lines:[CartLineUpdateInput!]!){result:cartLinesUpdate(cartId:$cartId,lines:$lines)${result}}`;
export const remove = `mutation Remove($cartId:ID!, $lineIds:[ID!]!){result:cartLinesRemove(cartId:$cartId,lineIds:$lineIds)${result}}`;
