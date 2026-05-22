import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { QueryCommand, ScanCommand } from "@aws-sdk/lib-dynamodb"
import { dynamo } from "../lib/dynamodb";
import { internalError, ok, notFound } from "../lib/response"
import { withCors } from "../common/cors";


const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;

export async function handler(event: APIGatewayProxyEvent) : Promise <APIGatewayProxyResult> {
    try {
        const sellerId= event.pathParameters?.sellerId;
        if(!sellerId){
            return ok({ products: [] })
        }

        const result = await dynamo.send(
            new QueryCommand({
                TableName: PRODUCTS_TABLE,
                IndexName: "SellerIndex",
                KeyConditionExpression: "sellerId = :sellerId",
                ExpressionAttributeValues: {":sellerId": sellerId}
            })
        )
        return ok({ products: result.Items ?? []});
    } catch (error) {
        console.error("error en getuser", error);
        return internalError("Internal Server Error")
    }
}

export const listProductsBySeller = withCors(handler)