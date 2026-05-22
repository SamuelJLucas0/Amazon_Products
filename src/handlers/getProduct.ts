import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { GetCommand } from "@aws-sdk/lib-dynamodb"
import { dynamo } from "../lib/dynamodb";
import { internalError, ok, notFound } from "../lib/response"
import { withCors } from "../common/cors";


const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;

async function handler(event: APIGatewayProxyEvent) : Promise <APIGatewayProxyResult> {
    try {
        const productId = event.pathParameters?.id;
        if(!productId){
            return notFound("Not Found");
        }
        
        const result = await dynamo.send(
           new GetCommand({TableName: PRODUCTS_TABLE, Key: {productId}}) 
        )

        if(!result.Item){
            return notFound("Not Found")
        }

        return ok({ product: result.Item });
    } catch (error) {
        console.error("error en getuser", error);
        return internalError("Internal Server Error")
    }
}

export const getProduct = withCors(handler)