import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { GetCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb"
import { dynamo } from "../lib/dynamodb";
import { internalError, ok, notFound, forbidden } from "../lib/response"
import { withCors } from "../common/cors";


const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;

async function handler(event: APIGatewayProxyEvent) : Promise <APIGatewayProxyResult> {
    try {
        const productId = event.pathParameters?.id;
        if(!productId){
            return notFound("Not Found")
        }

        const callerId = event.requestContext.authorizer?.userId;
        const existing = await dynamo.send(
           new GetCommand({TableName: PRODUCTS_TABLE, Key: {productId}}) 
        )

        if(!existing.Item){
            return notFound("Not Found")
        }

        if(existing.Item.sellerId !== callerId){
            return forbidden("Forbidden");
        }

        await dynamo.send(
            new DeleteCommand({TableName: PRODUCTS_TABLE, Key: {productId}})
        )
        return ok({ message: "Producto borrado exitosamente" });
    } catch (error) {
        console.error("error en getuser", error);
        return internalError("Internal Server Error")
    }
}

export const deleteProduct = withCors(handler)