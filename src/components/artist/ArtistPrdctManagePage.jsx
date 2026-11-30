import { Card, Col, Container, Row } from "react-bootstrap";
import ArtistPrdctManageForm from "./ArtistPrdctManageForm";

export default function ArtistPrdctManagePage() {
    return (
        <div>
            <Container>
                <Row>
                    <Col>
                        <Card>
                            <Card.Body>
                                <ArtistPrdctManageForm/>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </Container>
        </div>
    );
}