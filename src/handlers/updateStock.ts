import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { GetCommand, UpdateCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb"
import { dynamo } from "../lib/dynamodb";
import { badRequest, internalError, ok, unauthorized, notFound, forbidden, create } from "../lib/response"
import { Product } from "../types/product";
import { v4 as uuidv4 } from  "uuid";
import { withCors } from "../common/cors";
import { handler } from "./listProductsBySeller";

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;

async function handlerStock(event: APIGatewayProxyEvent) : Promise <APIGatewayProxyResult> {
    try {
        const productId = event.pathParameters?.id;
        if(!productId){
            return notFound("Not Found");
        }

        const existing = await dynamo.send(
            new GetCommand({
                TableName: PRODUCTS_TABLE,
                Key: { productId }
            })
        )

        if(!existing.Item){
            return notFound("Not Found")
        }

        const body = JSON.parse(event.body ?? "{}");
        const { quantity } = body;

        if(quantity === undefined || typeof quantity !== "number" || !Number.isInteger(quantity) || quantity <= 0){
            return badRequest("El stock debe de ser un  valor positivo entero");
        }

        if(existing.Item.stock < quantity){
            return badRequest("Insuficiente stock")
        }

        const now = new Date().toISOString();
        await dynamo.send(
            new UpdateCommand({
                TableName: PRODUCTS_TABLE,
                Key: { productId },
                UpdateExpression: "SET stock = stock - :quantity, updatedAt = :updatedAt",
                ConditionExpression: "stock >= :quantity",
                ExpressionAttributeValues: { ":quantity" : quantity, ":updatedAt": now}
            })
        )

        return ok({ message: "stock actualizado exitosamente" });
    } catch (error) {
        console.error("error en getuser", error);
        return internalError("Internal Server Error")
    }
}

export const updateStock = withCors(handlerStock)