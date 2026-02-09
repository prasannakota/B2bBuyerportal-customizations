import B3Request from '@/shared/service/request/b3Fetch';

const updateCustomerShoppingList = `mutation UpdateB2CShoppingList($id: Int!, $shoppingListData: CustomerShoppingListsInputType!){
  customerShoppingListsUpdate(id: $id, shoppingListData: $shoppingListData) {
    shoppingList {
      id
    }
  }
}`;

interface B2CShoppingListUpdateResponse {
  customerShoppingListsUpdate: {
    shoppingList: {
      id: number;
    };
  };
}

interface ShoppingListVariables {
  id: string | number;
  name: string;
  description: string;
  channelId: number;
  projectType?: string;
  zone?: string;
  designationSchedule?: string;
  deliveryDate?: string;
}

export const updateB2CShoppingListDetails = (data: ShoppingListVariables) =>
  B3Request.graphqlB2B<B2CShoppingListUpdateResponse>({
    query: updateCustomerShoppingList,
    variables: {
      id: Number(data.id),
      shoppingListData: {
        name: data.name,
        description: data.description,
        channelId: data?.channelId ? Number(data.channelId) : 1,
        projectType: data.projectType,
        zone: data.zone,
        designationSchedule: data.designationSchedule,
        deliveryDate: data.deliveryDate,
      },
    },
  });
